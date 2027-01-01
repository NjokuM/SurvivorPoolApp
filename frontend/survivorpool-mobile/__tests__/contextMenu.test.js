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

  it('keeps inside the side gutters', () => {
    expect(menuPosition({ ...base, anchor: { x: 300, y: 200, width: 80, height: 40 } }).left).toBe(390 - 16 - 240);
    expect(menuPosition({ ...base, anchor: { x: 0, y: 200, width: 80, height: 40 } }).left).toBe(16);
  });
});
