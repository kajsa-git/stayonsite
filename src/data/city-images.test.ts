import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { cities } from './cities';
import { cityImage } from './city-images';

describe('cityImage', () => {
  it('varje publicerad ort har en egen läsbar WebP-bild', async () => {
    const used = new Map<string, string>();
    for (const city of cities) {
      const src = cityImage(city.slug);
      expect(src, `${city.name}: lägg till ett lokalt motiv och en källa i city-image-briefs.json`).toBe(`/images/homeowner-cities/${city.slug}.webp`);
      const file = path.join('public', src!);
      expect(fs.existsSync(file), `${city.name}: bildfilen ${file} saknas`).toBe(true);
      const bytes = fs.readFileSync(file);
      const image = sharp(bytes);
      expect(await image.metadata(), file).toMatchObject({ format: 'webp', width: 1376, height: 768 });
      const pixels = await image.removeAlpha().raw().toBuffer();
      const hash = createHash('sha256').update(pixels).digest('hex');
      expect(used.has(hash), `${city.name} har samma bild som ${used.get(hash)}`).toBe(false);
      used.set(hash, city.name);
    }
  }, 60_000);

  it('visar Horndals egen miljöbild', () => {
    expect(cityImage('horndal')).toBe('/images/homeowner-cities/horndal.webp');
  });

  it('ger null för orter utan bild', () => {
    expect(cityImage('ort-utan-bild')).toBeNull();
  });
});
