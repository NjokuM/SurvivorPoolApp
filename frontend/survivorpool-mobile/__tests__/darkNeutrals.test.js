// Dark mode backgrounds are grey, not green (Michael, 2026-12-18: the old
// green-tinted dark scale read as a green background on the phone).
import { neutralDark } from '../src/theme/palette';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

describe('dark neutrals', () => {
  it.each(Object.entries(neutralDark))('step %s has no green cast', (_, hex) => {
    const [r, g, b] = rgb(hex);
    // Green must never lead; a slight cool (blue) lean like iOS is fine.
    expect(g - r).toBeLessThanOrEqual(1);
    expect(g - b).toBeLessThanOrEqual(1);
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(8);
  });
});
