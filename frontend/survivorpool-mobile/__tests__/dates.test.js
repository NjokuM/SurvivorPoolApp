import {
  formatTime,
  formatDayTime,
  formatShortDate,
  formatDayHeader,
  formatStartsLabel,
  calendarDaysBetween,
  dayKey,
  formatScore,
  plural,
} from '../src/utils/format';

// Local times, so the tests hold in any time zone. The clock part follows
// the machine's locale, so it is compared through formatTime itself.
const at = (day, h, m = 0) => new Date(2026, 11, day, h, m);

describe('date words', () => {
  it('writes short and long day forms', () => {
    expect(formatDayTime(at(12, 15))).toBe(`Sat ${formatTime(at(12, 15))}`);
    expect(formatShortDate(at(19, 20))).toBe('Sat 19 Dec');
    expect(formatDayHeader(at(12, 15))).toBe('Saturday 12 December');
  });

  it('groups by local calendar day', () => {
    expect(dayKey(at(12, 0, 1))).toBe(dayKey(at(12, 23, 59)));
    expect(dayKey(at(12, 23, 59))).not.toBe(dayKey(at(13, 0, 1)));
    expect(calendarDaysBetween(at(12, 23), at(13, 1))).toBe(1);
  });
});

describe('formatStartsLabel (Summary hero)', () => {
  const kickoff = at(12, 12, 30);

  it('says "today" under 24 hours on the same day', () => {
    expect(formatStartsLabel(kickoff, at(12, 9))).toBe(`Starts today at ${formatTime(kickoff)}`);
  });

  it('says "tomorrow" under 24 hours on the next day', () => {
    expect(formatStartsLabel(kickoff, at(11, 20))).toBe(`Starts tomorrow at ${formatTime(kickoff)}`);
  });

  it('uses the day name when more than 24 hours away, even if that is tomorrow', () => {
    // pool-summary.md H2: Friday 10:00 before a Saturday 12:30 start.
    expect(formatStartsLabel(kickoff, at(11, 10))).toBe(`Starts Sat ${formatTime(kickoff)}`);
  });

  it('uses the date a week or more out, so the day name is never ambiguous', () => {
    expect(formatStartsLabel(at(19, 12, 30), at(12, 9))).toBe('Starts Sat 19 Dec');
  });
});

describe('formatScore and plural', () => {
  it('uses an en dash with no spaces', () => {
    expect(formatScore(2, 1)).toBe('2–1');
  });

  it('pluralises', () => {
    expect(plural(1, 'life', 'lives')).toBe('1 life');
    expect(plural(2, 'life', 'lives')).toBe('2 lives');
    expect(plural(0, 'life', 'lives')).toBe('0 lives');
  });
});
