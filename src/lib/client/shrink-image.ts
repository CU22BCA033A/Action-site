/**
 * Shrinks a photo in the browser before upload, so a 6 to 12 MB phone camera
 * picture becomes a few hundred KB. Uploads then stay well under the server's
 * size limit (and Vercel's 4.5 MB request limit) and finish quickly on mobile
 * data. The server still checks and re-encodes every image.
 */
const MAX_SIDE = 1600;
const QUALITY = 0.86;

const HEIC = /\.(heic|heif)$/i;

function looksHeic(file: File) {
  return /image\/hei[cf]/i.test(file.type) || HEIC.test(file.name);
}

/**
 * Opens any image the browser can read. iPhone HEIC photos, which most
 * browsers cannot open, go through a HEIC decoder that is downloaded only
 * when such a photo is picked.
 */
async function openImage(file: File): Promise<ImageBitmap | null> {
  if (!looksHeic(file)) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    } catch {
      // Fall through: some HEIC files carry no type or a generic name.
    }
  }
  try {
    const { heicTo, isHeic } = await import("heic-to/csp");
    if (!looksHeic(file) && !(await isHeic(file))) return null;
    const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
    return await createImageBitmap(jpeg);
  } catch {
    return null;
  }
}

/**
 * Prepares any photo for upload: opens it (JPEG, PNG, WebP, GIF, AVIF, BMP,
 * iPhone HEIC and whatever else the browser reads), scales it down and
 * saves it as JPEG. Small JPEG, PNG and WebP files are sent unchanged.
 */
export async function shrinkImage(file: File, maxSide = MAX_SIDE, keepTransparency = false): Promise<File> {
  const imageLike = file.type.startsWith("image/") || HEIC.test(file.name) || file.type === "";
  if (!imageLike) return file;
  const simple = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (simple && file.size < 1.5 * 1024 * 1024) {
    // Already small and in a format the server reads: only check its size.
    try {
      const probe = await createImageBitmap(file);
      const fits = Math.max(probe.width, probe.height) <= maxSide;
      probe.close();
      if (fits) return file;
    } catch {
      return file;
    }
  }
  const bitmap = await openImage(file);
  if (!bitmap) return file; // The server decides, and explains if it cannot read it.
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    if (!keepTransparency) {
      // White behind transparent areas, since JPEG has no transparency.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    const type = keepTransparency ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
    if (!blob) return file;
    const name = (file.name.replace(/\.[^.]+$/, "") || "photo") + (keepTransparency ? ".png" : ".jpg");
    return new File([blob], name, { type, lastModified: Date.now() });
  } catch {
    return file;
  } finally {
    bitmap.close();
  }
}

/** Replaces the file in an <input type="file"> with its shrunk version. */
export async function shrinkFileInput(input: HTMLInputElement, maxSide = MAX_SIDE, keepTransparency = false): Promise<File | null> {
  const file = input.files?.[0];
  if (!file) return null;
  const small = await shrinkImage(file, maxSide, keepTransparency);
  if (small !== file && typeof DataTransfer !== "undefined") {
    try {
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
    } catch {
      /* older browsers: the original file is sent and the server decides */
    }
  }
  return small;
}
