import { describe, expect, it } from 'vitest';
import { pickReviews } from './CityReviews';

describe('pickReviews', () => {
  it('ger tre olika omdömen och samma urval varje gång för en ort', () => {
    const first = pickReviews('boden');
    expect(new Set(first).size).toBe(3);
    expect(pickReviews('boden')).toEqual(first);
  });

  it('varierar urvalet mellan orter', () => {
    const picks = new Set(['boden', 'lulea', 'gavle', 'oskarshamn', 'ludvika'].map((s) => pickReviews(s)[0]));
    expect(picks.size).toBeGreaterThan(1);
  });
});
