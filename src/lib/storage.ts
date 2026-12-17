import "server-only";
import { supabaseOrigin } from "@/lib/supabase-url";
import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp, { type Sharp } from "sharp";
import { getEnv } from "@/lib/env";
import { MEDIA_BUCKET } from "@/lib/media";
import { ensureMediaBucket, serviceHeaders } from "@/lib/supabase-admin";

export const MAX_UPLOAD_BYTES = Math.floor(3.5 * 1024 * 1024);

export type ImageKind = "player" | "logo";

/** Width cap and byte budget per kind (free storage limits). */
const SPEC: Record<ImageKind, { size: number; budget: number; folder: string; fit: "cover" | "inside" }> = {
  player: { size: 800, budget: 120 * 1024, folder: "players", fit: "cover" },
  logo: { size: 400, budget: 40 * 1024, folder: "logos", fit: "inside" },
};

export class UploadError extends Error {}
/** Saving to storage failed: not the uploader's fault, worth a retry. */
export class StorageError extends Error {}

export type SniffedImage = "jpeg" | "png" | "webp" | "gif" | "avif" | "heic" | "tiff" | "bmp";

/**
 * The image type, judged by the file's first bytes, never its name. SVG is
 * never accepted (it can carry scripts). Browsers convert HEIC and BMP to
 * JPEG before upload; the server reads the rest itself.
 */
export function sniffImage(buf: Uint8Array): SniffedImage | null {
  const at = (i: number, ...bytes: number[]) => buf.length >= i + bytes.length && bytes.every((b, k) => buf[i + k] === b);
  const ascii = (i: number, text: string) => at(i, ...[...text].map((c) => c.charCodeAt(0)));
  if (at(0, 0xff, 0xd8, 0xff)) return "jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "webp";
  if (ascii(0, "GIF87a") || ascii(0, "GIF89a")) return "gif";
  if (at(0, 0x49, 0x49, 0x2a, 0x00) || at(0, 0x4d, 0x4d, 0x00, 0x2a)) return "tiff";
  if (ascii(0, "BM")) return "bmp";
  if (ascii(4, "ftyp")) {
    const brand = String.fromCharCode(...buf.slice(8, 12));
    if (brand === "avif" || brand === "avis") return "avif";
    if (["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"].includes(brand)) return "heic";
  }
  return null;
}

/**
 * Validates and re-encodes an upload. Metadata (including EXIF location) is
 * dropped because sharp writes none unless asked. Quality steps down until
 * the file fits its budget.
 */
export async function processImage(file: File, kind: ImageKind): Promise<Buffer> {
  if (file.size === 0) throw new UploadError("The file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("The file is larger than 3.5 MB. Choose a smaller photo.");
  const input = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(input);
  if (!type) throw new UploadError("That file is not a photo. Choose a picture from your phone or computer.");
  const spec = SPEC[kind];
  let pipeline: Sharp;
  try {
    // animated: false keeps only the first frame of a GIF or animated WebP.
    pipeline = sharp(input, { failOn: "error", limitInputPixels: 40_000_000, animated: false }).rotate();
    const meta = await pipeline.metadata();
    if (!meta.width || !meta.height) throw new Error("no size");
  } catch {
    // HEIC and BMP are normally converted by the browser before upload; this
    // is reached only when that conversion was not possible.
    throw new UploadError(
      type === "heic"
        ? "This iPhone photo (HEIC) could not be opened. Try again in Safari or Chrome, or take a screenshot of it and upload that."
        : "That picture could not be opened. Try another photo, or take a screenshot of it and upload that.",
    );
  }
  const resized = pipeline.resize(spec.size, spec.size, { fit: spec.fit, position: "attention", withoutEnlargement: true });
  const base = await resized.toBuffer();
  for (const quality of [80, 72, 64, 56, 48, 40]) {
    const out = await sharp(base).webp({ quality, effort: 5 }).toBuffer();
    if (out.length <= spec.budget || quality === 40) return out;
  }
  throw new UploadError("That image could not be compressed.");
}

function newKey(kind: ImageKind) {
  return `${SPEC[kind].folder}/${randomBytes(12).toString("hex")}.webp`;
}

/** Stores a processed image and returns its storage key, such as players/abc.webp. */
export async function storeImage(file: File, kind: ImageKind): Promise<string> {
  const body = await processImage(file, kind);
  const key_ = newKey(kind);
  const env = getEnv();
  if (env.storageDriver === "supabase") {
    const base = supabaseOrigin(env.NEXT_PUBLIC_SUPABASE_URL);
    const key = env.SUPABASE_SERVICE_ROLE_KEY!;
    const upload = () =>
      fetch(`${base}/storage/v1/object/${MEDIA_BUCKET}/${key_}`, {
        method: "POST",
        headers: serviceHeaders(key, { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "x-upsert": "false" }),
        body: new Uint8Array(body),
        cache: "no-store",
      });
    let res = await upload().catch(() => null);
    // A missing bucket is created on the spot (for example after a new Supabase project).
    if (res && !res.ok && (res.status === 404 || /bucket not found/i.test(await res.clone().text().catch(() => "")))) {
      const problem = await ensureMediaBucket(base, key);
      if (!problem) res = await upload().catch(() => null);
    }
    if (!res || !res.ok) {
      const detail = res ? `${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}` : "network error";
      console.error(`storage: upload failed (${detail}). Open /api/health for the cause.`);
      throw new StorageError("The photo could not be saved just now. Try again in a minute.");
    }
  } else {
    const path = join(process.cwd(), "public", "media", key_);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  }
  return key_;
}

/** Best effort: a leftover file only costs storage, never correctness. */
export async function deleteImage(key: string | null | undefined): Promise<void> {
  if (!key || !/^(players|logos)\/[a-f0-9]{24}\.webp$/.test(key)) return;
  const env = getEnv();
  try {
    if (env.storageDriver === "supabase") {
      await fetch(`${supabaseOrigin(env.NEXT_PUBLIC_SUPABASE_URL)}/storage/v1/object/${MEDIA_BUCKET}/${key}`, {
        method: "DELETE",
        headers: serviceHeaders(env.SUPABASE_SERVICE_ROLE_KEY!),
      });
    } else {
      await unlink(join(process.cwd(), "public", "media", key));
    }
  } catch {
    /* already gone */
  }
}
