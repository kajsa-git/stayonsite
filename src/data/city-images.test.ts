import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cities } from './cities';
import { cityImage } from './city-images';

describe('cityImage', () => {
  it('pekar bara på bilder som finns på disk', () => {
    for (const city of cities) {
      const src = cityImage(city.slug);
      if (src) expect(fs.existsSync(path.join('public', src)), src).toBe(true);
    }
  });

  it('ger null för orter utan bild', () => {
    expect(cityImage('horndal')).toBeNull();
  });
});
