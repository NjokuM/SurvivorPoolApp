// Where the hold menu floats (Michael, 2027-01-01: "that kind of floating
// list", like pinning a chat in Instagram or Snapchat).
import { menuPosition } from '../src/utils/contextMenu';

const base = {
  menuHeight: 48,
  menuWidth: 240,
  window: { width: 390, height: 844 },
  insets: { top: 47, bottom: 34 },
  gutter: 16,
  gap: 8,
};

describe('menuPosition', () => {
  it('floats under the held card when there is room', () => {
    const p = menuPosition({ ...base, anchor: { x: 16, y: 200, width: 358, height: 150 } });
    expect(p).toEqual({ top: 358, left: 16, above: false });
  });

  it('goes above a card near the bottom of the screen', () => {
    const p = menuPosition({ ...base, anchor: { x: 16, y: 620, width: 358, height: 150 } });
    expect(p.top).toBe(620 - 8 - 48);
    expect(p.above).toBe(true);
  });

  it('stays on screen for a card that fills it', () => {
    const p = menuPosition({ ...base, anchor: { x: 16, y: 60, width: 358, height: 760 } });
    expect(p.top).toBe(844 - 34 - 16 - 48);
  });

  it('keeps on screen, inside the gutters unless the item reaches past them', () => {
    expect(menuPosition({ ...base, anchor: { x: 300, y: 200, width: 80, height: 40 } }).left).toBe(390 - 16 - 240);
    expect(menuPosition({ ...base, anchor: { x: 40, y: 200, width: 80, height: 40 } }).left).toBe(40);
    expect(menuPosition({ ...base, anchor: { x: -10, y: 200, width: 80, height: 40 } }).left).toBe(0);
  });
});

// Design review 2027-01-01: the held card lifts around its centre, so the
// menu lines up with where the card looks.
describe('menuPosition with the lift', () => {
  it('lines up with the scaled card', () => {
    const anchor = { x: 16, y: 200, width: 358, height: 150 };
    const p = menuPosition({ ...base, anchor, scale: 1.02 });
    expect(p.left).toBeCloseTo(16 - 358 * 0.01);
    expect(p.top).toBeCloseTo(200 + 150 + 150 * 0.01 + 8);
  });
});

describe('menuPosition centred', () => {
  it('sits under the middle of a centred button', () => {
    const p = menuPosition({ ...base, align: 'center', anchor: { x: 150, y: 200, width: 90, height: 30 } });
    expect(p.left).toBe(150 + 45 - 120);
  });
});
