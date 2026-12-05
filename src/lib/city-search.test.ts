import { describe, expect, it } from 'vitest';
import { searchCities } from './city-search';

describe('searchCities', () => {
  it('hittar orten utan å/ä/ö och med början av namnet först', () => {
    expect(searchCities('gavle')[0].city.slug).toBe('gavle');
    expect(searchCities('Lu').map((h) => h.city.slug).slice(0, 2)).toEqual(['ludvika', 'lulea']);
  });

  it('hittar stadssidan via en närliggande ort', () => {
    const [hit] = searchCities('Avesta');
    expect(hit.city.slug).toBe('horndal');
    expect(hit.via).toBe('Avesta');
  });

  it('ger inget för en enda bokstav eller okänd ort', () => {
    expect(searchCities('g')).toEqual([]);
    expect(searchCities('Xyzby')).toEqual([]);
  });
});
