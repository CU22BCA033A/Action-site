/**
 * Builds every logo size from the owner's AuctionX logo
 * (src/assets/brand/auctionx-logo-source.webp): the full logo for the intro,
 * the emblem (the X and gavel, without the words) for the header and the
 * favicons. Run with `npm run icons` after replacing the source. Output is
 * committed.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const SRC = join(process.cwd(), "src", "assets", "brand", "auctionx-logo-source.webp");
const BG = "#06060c";
const pub = join(process.cwd(), "public");
mkdirSync(join(pub, "brand"), { recursive: true });

/** The X and gavel, cropped square from the 765x740 source (the words sit below y 580). */
const EMBLEM = { left: 118, top: 48, width: 524, height: 524 };
const emblem = () => sharp(SRC).extract(EMBLEM);

/** Emblem on a dark rounded tile (or a square one for platforms that mask icons themselves). */
async function tile(size: number, padRatio: number, rounded: boolean) {
  const inner = Math.round(size * (1 - padRatio * 2));
  const mark = await emblem().resize(inner, inner).png().toBuffer();
  const r = rounded ? Math.round(size * 0.2) : 0;
  const base = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="${BG}"/></svg>`);
  const off = Math.round((size - inner) / 2);
  return sharp(base).composite([{ input: mark, left: off, top: off }]).png({ compressionLevel: 9, palette: size >= 128, quality: 92 }).toBuffer();
}

/** ICO container holding PNG images (supported by every current browser). */
function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = 6 + dir.length;
  images.forEach((img, i) => {
    const o = i * 16;
    dir.writeUInt8(img.size >= 256 ? 0 : img.size, o);
    dir.writeUInt8(img.size >= 256 ? 0 : img.size, o + 1);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(img.data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += img.data.length;
  });
  return Buffer.concat([header, dir, ...images.map((i) => i.data)]);
}

async function main() {
  writeFileSync(join(pub, "brand", "auctionx-logo.webp"), await sharp(SRC).resize({ width: 640 }).webp({ quality: 90, alphaQuality: 100 }).toBuffer());
  writeFileSync(join(pub, "brand", "auctionx-emblem.webp"), await emblem().resize(96, 96).webp({ quality: 90, alphaQuality: 100 }).toBuffer());
  writeFileSync(join(pub, "brand", "auctionx-emblem-lg.webp"), await emblem().resize(448, 448).webp({ quality: 88, alphaQuality: 100 }).toBuffer());
  // The share image (next/og) needs PNG.
  writeFileSync(join(process.cwd(), "src", "assets", "brand", "emblem-256.png"), await emblem().resize(256, 256).png({ compressionLevel: 9, palette: true, quality: 92 }).toBuffer());
  for (const s of [32, 192, 512]) writeFileSync(join(pub, "brand", `icon-${s}.png`), await tile(s, s <= 32 ? 0 : 0.04, true));
  writeFileSync(join(pub, "brand", "icon-maskable-512.png"), await tile(512, 0.14, false));
  writeFileSync(join(pub, "apple-icon.png"), await tile(180, 0.06, false));
  writeFileSync(join(pub, "favicon.ico"), ico([{ size: 16, data: await tile(16, 0, true) }, { size: 32, data: await tile(32, 0, true) }, { size: 48, data: await tile(48, 0, true) }]));
  console.log("logo and icons written to public/brand");
}

void main();
