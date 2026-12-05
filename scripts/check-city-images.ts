import { createHash } from 'node:crypto';
import path from 'node:path';
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { cities } from '../src/data/cities';
import { cityImage } from '../src/data/city-images';
import briefs from '../src/data/city-image-briefs.json';
import { prepareCityImages } from './prepare-city-images.mjs';

await prepareCityImages(briefs);

const used = new Map<string, string>();
for (const city of cities) {
  const src = cityImage(city.slug);
  if (!src) throw new Error(`${city.name}: lägg till ett lokalt motiv och en källa i city-image-briefs.json.`);
  const file = path.join('public', src);
  if (!existsSync(file)) throw new Error(`${city.name}: bildfilen ${file} saknas.`);
  const image = sharp(file);
  const { format, width, height } = await image.metadata();
  if (format !== 'webp' || width !== 1376 || height !== 768) {
    throw new Error(`${file} ska vara en WebP-bild på 1376 × 768 pixlar.`);
  }
  const pixels = await image.removeAlpha().raw().toBuffer();
  const hash = createHash('sha256').update(pixels).digest('hex');
  if (used.has(hash)) throw new Error(`${city.name} har samma bild som ${used.get(hash)}.`);
  used.set(hash, city.name);
}
console.log(`Kontrollerade egna bilder för ${cities.length} stadssidor.`);
