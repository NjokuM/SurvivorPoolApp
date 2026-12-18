// Pressed feedback has to be visible (Michael, 2026-12-18: some buttons gave
// no feedback when pressed - an accessibility risk). The shared `pressed`
// overlay used by buttons, icon buttons, table rows, tabs and option cards
// was 6-8% and couldn't be seen.
jest.mock('react-native', () => ({
  Platform: { OS: 'ios', select: (o) => o.ios ?? o.default },
  StyleSheet: { hairlineWidth: 1, create: (s) => s },
}));

const { dark, light } = require('../src/theme/tokens');

const alphaOf = (rgba) => Number(/rgba\([^)]*,\s*([\d.]+)\)/.exec(rgba)?.[1]);

describe('pressed overlay', () => {
  it('is strong enough to see in light mode', () => {
    expect(alphaOf(light.pressed)).toBeGreaterThanOrEqual(0.12);
  });

  it('is strong enough to see in dark mode', () => {
    expect(alphaOf(dark.pressed)).toBeGreaterThanOrEqual(0.14);
  });
});
