import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cities } from './cities';
import { cityImage } from './city-images';

describe('cityImage', () => {
  it('kopplar varje stadssida till ortens egen bildfil', () => {
    for (const city of cities) {
      const src = cityImage(city.slug);
      expect(src, `${city.name}: lägg till ett lokalt motiv och en källa i city-image-briefs.json`).toBe(`/images/homeowner-cities/${city.slug}.webp`);
      const file = path.join('public', src!);
      expect(fs.existsSync(file), `${city.name}: bildfilen ${file} saknas`).toBe(true);
    }
  });

  it('visar Horndals egen miljöbild', () => {
    expect(cityImage('horndal')).toBe('/images/homeowner-cities/horndal.webp');
  });

  it('ger null för orter utan bild', () => {
    expect(cityImage('ort-utan-bild')).toBeNull();
  });
});
