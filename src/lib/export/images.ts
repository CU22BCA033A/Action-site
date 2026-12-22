import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { mediaUrl } from "@/lib/media";

/**
 * An uploaded photo or logo as a PNG data URL for the PDF and image
 * renderers (they cannot read WebP). Returns null if it cannot be loaded, so
 * an export never fails because of one missing picture.
 */
export async function imageDataUrl(path: string | null | undefined, w: number, h: number, fit: "cover" | "contain"): Promise<string | null> {
  const url = mediaUrl(path);
  if (!url) return null;
  try {
    let raw: Buffer;
    if (url.startsWith("/")) raw = await readFile(join(process.cwd(), "public", url));
    else {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      raw = Buffer.from(await res.arrayBuffer());
    }
    const png = await sharp(raw).resize(w, h, { fit, position: "top", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch (err) {
    console.error("export: could not load an image:", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Loads many images with a small concurrency limit, keyed by path. */
export async function imageMap(paths: (string | null | undefined)[], w: number, h: number, fit: "cover" | "contain", limit = 6): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  const out = new Map<string, string>();
  let i = 0;
  const worker = async () => {
    while (i < unique.length) {
      const p = unique[i++]!;
      const d = await imageDataUrl(p, w, h, fit);
      if (d) out.set(p, d);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, unique.length) }, worker));
  return out;
}

/** A valid #rrggbb or the fallback. */
export function hexOr(v: string | null | undefined, fallback: string): string {
  return v && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
}

/** #rrggbb plus alpha as rgba(), for renderers that do not read 8-digit hex. */
export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function brandEmblem(): Promise<string> {
  return readFile(join(process.cwd(), "src", "assets", "brand", "emblem-256.png")).then((b) => `data:image/png;base64,${b.toString("base64")}`);
}
