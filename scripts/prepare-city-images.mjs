import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { link, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const imageDirectory = 'public/images/homeowner-cities';

function isHttps(value) {
  return typeof value === 'string' && URL.canParse(value) && new URL(value).protocol === 'https:';
}

export async function saveCityImage(source, target) {
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    await sharp(source).rotate().resize(1376, 768, { fit: 'cover' }).webp({ quality: 79 }).toFile(temporary);
    // Publicera bara hela filer. En parallell körning kan ha blivit klar först.
    try {
      await link(temporary, target);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function prepareCityImages(briefs, { directory = imageDirectory, slug, input } = {}) {
  if (slug && !Object.hasOwn(briefs, slug)) {
    throw new Error(`Lägg till motiv och källa för ${slug} i src/data/city-image-briefs.json.`);
  }
  for (const [city, brief] of Object.entries(briefs)) {
    if (slug && slug !== city) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(city) || !brief || typeof brief.motif !== 'string'
        || !brief.motif.trim() || !isHttps(brief.reference) || (brief.imageUrl !== undefined && !isHttps(brief.imageUrl))) {
      throw new Error(`Kontrollera ortsnamn, namngivet motiv och https-länkar för ${city} i city-image-briefs.json.`);
    }

    const target = path.join(directory, city + '.webp');
    if (existsSync(target)) continue;
    let source = input;
    if (!source) {
      if (!brief.imageUrl) {
        throw new Error(`${city} saknar bild på ${brief.motif}. Förbered den med: node scripts/prepare-city-images.mjs ${city} <bildfil>`);
      }
      const response = await fetch(brief.imageUrl, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`Kunde inte hämta bilden för ${city} (HTTP ${response.status}).`);
      source = Buffer.from(await response.arrayBuffer());
    }
    await saveCityImage(source, target);
    console.log(`Ortsbild klar: ${target} (${brief.motif})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [slug, input, ...extra] = process.argv.slice(2);
  if (extra.length || Boolean(slug) !== Boolean(input)) {
    throw new Error('Använd node scripts/prepare-city-images.mjs [<ortens slug> <lokal bildfil>]');
  }
  const briefs = JSON.parse(await readFile(new URL('../src/data/city-image-briefs.json', import.meta.url), 'utf8'));
  await prepareCityImages(briefs, { slug, input });
}
