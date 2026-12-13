import {
  formatGoalDifference,
  formatSigned,
  ordinal,
  formatRank,
  formatTableRank,
  spokenRank,
  spokenSigned,
} from '../src/utils/format';

describe('ordinal', () => {
  it.each([
    [1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [10, '10th'],
    [11, '11th'], [12, '12th'], [13, '13th'], [21, '21st'], [22, '22nd'],
    [23, '23rd'], [101, '101st'], [111, '111th'], [112, '112th'],
  ])('%i -> %s', (n, expected) => {
    expect(ordinal(n)).toBe(expected);
  });
});

describe('formatRank', () => {
  it('shows the position only', () => {
    expect(formatRank(1)).toBe('1st');
    expect(formatRank(2, false)).toBe('2nd');
  });

  it('prefixes a shared position with =', () => {
    expect(formatRank(1, true)).toBe('=1st');
    expect(formatRank(12, true)).toBe('=12th');
  });

  it('returns an empty string for an unknown rank, never a dash', () => {
    expect(formatRank(null)).toBe('');
    expect(formatRank(undefined, true)).toBe('');
    expect(formatRank('')).toBe('');
  });

  it('accepts numeric strings from the API', () => {
    expect(formatRank('3')).toBe('3rd');
  });
});

describe('formatTableRank', () => {
  it('shows a plain number, = only when shared', () => {
    expect(formatTableRank(3)).toBe('3');
    expect(formatTableRank(1, true)).toBe('=1');
  });

  it('is empty for an unknown rank', () => {
    expect(formatTableRank(null)).toBe('');
  });
});

describe('formatSigned', () => {
  it('uses + for positive, U+2212 for negative and a bare 0', () => {
    expect(formatSigned(21)).toBe('+21');
    expect(formatSigned(-3)).toBe('−3');
    expect(formatSigned(0)).toBe('0');
    expect(formatSigned(undefined)).toBe('0');
  });

  it('does not change formatGoalDifference used by current screens', () => {
    expect(formatGoalDifference(-3)).toBe('-3');
    expect(formatGoalDifference(4)).toBe('+4');
  });
});

describe('spoken forms', () => {
  it('reads shared ranks as equal', () => {
    expect(spokenRank(1, true)).toBe('equal 1st');
    expect(spokenRank(2)).toBe('2nd');
  });

  it('reads signs as words', () => {
    expect(spokenSigned(21)).toBe('plus 21');
    expect(spokenSigned(-3)).toBe('minus 3');
    expect(spokenSigned(0)).toBe('0');
  });
});
