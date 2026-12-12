import sharp from "sharp";

export function imageInfo(bytes: Buffer) {
  return sharp(bytes, { limitInputPixels: 60_000_000 }).metadata();
}
export function encodeImage(bytes: Buffer, format: "jpeg" | "webp", quality: number, width?: number, height?: number) {
  const img = sharp(bytes).rotate();
  if (width) img.resize({ width, height, fit: "inside", withoutEnlargement: true });
  return img[format]({ quality }).toBuffer();
}
