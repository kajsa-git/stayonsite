// Included only in the Workers build. R2 originals and variant keys are unchanged.
function images() {
  const binding = Reflect.get(globalThis, Symbol.for("__cloudflare-context__"))?.env?.IMAGES;
  if (!binding) throw Error("Missing Images binding");
  return binding;
}
function stream(bytes: Buffer) {
  return new Response(new Uint8Array(bytes)).body!;
}
export async function imageInfo(bytes: Buffer) {
  const meta = await images().info(stream(bytes));
  if (meta.width * meta.height > 60_000_000) throw Error("Image too large");
  return meta;
}
export async function encodeImage(bytes: Buffer, format: "jpeg" | "webp", quality: number, width?: number, height?: number) {
  let img = images().input(stream(bytes));
  if (width) img = img.transform({ width, ...(height ? { height } : {}), fit: "scale-down" });
  const result = await img.output({ format: "image/" + format, quality });
  return Buffer.from(await result.response().arrayBuffer());
}
