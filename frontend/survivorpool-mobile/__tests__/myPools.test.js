import { finishedSubtitle, pickDeadline, pickUrgent, poolStatus, poolSubtitle } from '../src/utils/myPools';

const now = new Date('2026-12-17T12:00:00Z');
const later = '2026-12-19T15:00:00Z';
const earlier = '2026-12-10T15:00:00Z';

describe('poolStatus', () => {
  it('needs a pick when the next gameweek is open and nothing is picked', () => {
    expect(poolStatus({ hasCurrentPick: false, earliestKickoff: later, user_stats: { lives_left: 2 } }, now)).toBe('pickNeeded');
  });

  it('is picked once there is a pick', () => {
    expect(poolStatus({ hasCurrentPick: true, earliestKickoff: later, user_stats: { lives_left: 2 } }, now)).toBe('picked');
  });

  it('says nothing between seasons, with no match to pick for', () => {
    expect(poolStatus({ hasCurrentPick: false, earliestKickoff: null, has_lives: false }, now)).toBeNull();
    expect(poolStatus({ hasCurrentPick: false, earliestKickoff: earlier, has_lives: false }, now)).toBeNull();
  });

  it('is out for a survivor player with no lives, not pick needed', () => {
    expect(poolStatus({ hasCurrentPick: false, earliestKickoff: later, user_stats: { lives_left: 0 } }, now)).toBe('out');
  });
});

describe('poolSubtitle', () => {
  it('shows lives and rank in a survivor pool', () => {
    expect(poolSubtitle({ user_stats: { lives_left: 2, rank: 3 } })).toBe('2 lives left · 3rd');
    expect(poolSubtitle({ user_stats: { lives_left: 1, rank: 1 } })).toBe('1 life left · 1st');
  });

  it('shows Out at 0 lives (the old screen showed 3 hearts)', () => {
    expect(poolSubtitle({ total_lives: 3, user_stats: { lives_left: 0, rank: 5 } })).toBe('Out · 5th');
  });

  it('shows points in a points pool', () => {
    expect(poolSubtitle({ has_lives: false, user_stats: { total_points: 12, rank: 1 } })).toBe('12 points · 1st');
    expect(poolSubtitle({ has_lives: false, user_stats: { total_points: 1 } })).toBe('1 point');
  });
});

describe('pickDeadline', () => {
  it('reads as a deadline', () => {
    expect(pickDeadline({ earliestKickoff: null })).toBeNull();
    expect(pickDeadline({ earliestKickoff: later })).toMatch(/^Starts (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d/);
  });
});

describe('finishedSubtitle', () => {
  it('names the winner and the finishing place', () => {
    expect(finishedSubtitle({ user_stats: { rank: 1, lives_left: 1 } })).toBe('Won');
    expect(finishedSubtitle({ has_lives: false, user_stats: { rank: 2, total_points: 9 } })).toBe('Finished 2nd, 9 points');
  });

  it('does not call 5th place a runner-up', () => {
    expect(finishedSubtitle({ user_stats: { rank: 5, lives_left: 1 } })).toBe('Finished 5th');
    expect(finishedSubtitle({ user_stats: { rank: 5, lives_left: 0 } })).toBe('Out, finished 5th');
  });
});

describe('pickUrgent', () => {
  it('is urgent only inside the last 24 hours', () => {
    expect(pickUrgent({ earliestKickoff: '2026-12-18T06:00:00Z' }, now)).toBe(true);
    expect(pickUrgent({ earliestKickoff: later }, now)).toBe(false);
    expect(pickUrgent({ earliestKickoff: earlier }, now)).toBe(false);
  });
});

describe('deadlineCountdown', () => {
  const { deadlineCountdown } = require('../src/utils/myPools');
  const now = new Date('2026-12-17T12:00:00Z');
  it('counts down in days, hours and minutes', () => {
    expect(deadlineCountdown({ earliestKickoff: '2026-12-19T16:30:00Z' }, now)).toBe('2d 4h');
    expect(deadlineCountdown({ earliestKickoff: '2026-12-17T17:20:00Z' }, now)).toBe('5h 20m');
    expect(deadlineCountdown({ earliestKickoff: '2026-12-17T12:40:00Z' }, now)).toBe('40m');
  });
  it('is null once kicked off or with no kickoff', () => {
    expect(deadlineCountdown({ earliestKickoff: '2026-12-17T11:00:00Z' }, now)).toBeNull();
    expect(deadlineCountdown({}, now)).toBeNull();
  });
});
