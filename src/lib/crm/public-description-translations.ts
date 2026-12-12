import { workerStorage } from "./cloudflare-sqlite";
import { unstable_cache } from "next/cache";
import { translatePropertyText } from "./property-translations";
import { publicTextProblems } from "./property-content-policy";
import type { PropertyDescription } from "@/lib/property-description";

// Repair older public records without rewriting their source or publication
// state. The exact source text participates in the persistent cache key.
async function translate(source: string) {
  const translated = await translatePropertyText({ publicDescription: source });
  if ([translated.publicDescriptionEn, translated.publicDescriptionPl].some((text) => publicTextProblems(text).length)) throw new Error("Översättningen behöver granskas.");
  return translated;
}
const nodeTranslate = unstable_cache(translate, ["public-property-description-translations-v1"], { revalidate: false });
async function translateDescription(source: string) {
  const storage = workerStorage();
  if (!storage) return nodeTranslate(source);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  const key = "public-translation:v1:" + Buffer.from(bytes).toString("hex");
  const cached = storage.kv.get(key) as Awaited<ReturnType<typeof translate>> | undefined;
  if (cached) return cached;
  const result = await translate(source);
  storage.kv.put(key, result);
  return result;
}

// Call only after existing publication and content-review gates.
export async function completePublicDescription<T extends PropertyDescription>(property: T): Promise<T> {
  const source = property.publicDescription?.trim();
  if (!source || (property.publicDescriptionEn?.trim() && property.publicDescriptionPl?.trim())) return property;
  try {
    const translated = await translateDescription(source);
    return { ...property,
      publicDescriptionEn: property.publicDescriptionEn?.trim() || translated.publicDescriptionEn,
      publicDescriptionPl: property.publicDescriptionPl?.trim() || translated.publicDescriptionPl,
    };
  } catch (error) {
    console.error("public-description-translation:", error instanceof Error ? error.message : "failed");
    return property;
  }
}
