import { encodeImage } from "@/lib/crm/image-codec";

type Fetcher = (input: string) => Promise<Pick<Response, "ok" | "arrayBuffer">>;

/**
 * Satori cannot render AVIF or WebP in ImageResponse. Use a JPEG for those
 * backgrounds and keep supported remote formats untouched.
 */
export async function prepareOgBackground(
  signedUrl: string,
  objectKey: string,
  fetcher: Fetcher = fetch,
): Promise<string | null> {
  if (!/\.(avif|webp)$/i.test(objectKey)) return signedUrl;

  try {
    const response = await fetcher(signedUrl);
    if (!response.ok) return null;

    const source = Buffer.from(await response.arrayBuffer());
    const jpeg = await encodeImage(source, "jpeg", 85, 1600);
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    // Render the branded fallback instead of failing the whole OG endpoint.
    return null;
  }
}
