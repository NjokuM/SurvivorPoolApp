import { compareVersions, storeUpdateState } from '../src/utils/appVersions';

describe('compareVersions', () => {
  it('compares each part as a number', () => {
    expect(compareVersions('1.10.0', '1.9.2')).toBe(1);
    expect(compareVersions('1.2.0', '1.3.0')).toBe(-1);
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
  });
  it('treats anything that isn’t a version as equal', () => {
    expect(compareVersions('abc', '1.0.0')).toBe(0);
    expect(compareVersions(null, '1.0.0')).toBe(0);
  });
});

describe('storeUpdateState', () => {
  // Michael, 2026-12-22: tell people when the App Store has a newer version.
  it('asks for an update when the store has a newer version', () => {
    expect(storeUpdateState('1.2.0', { latest: '1.3.0', minimum: null })).toBe('available');
  });
  it('requires it below the minimum', () => {
    expect(storeUpdateState('1.1.0', { latest: '1.3.0', minimum: '1.2.0' })).toBe('required');
  });
  it('says nothing when up to date, ahead (in review), or nothing is set', () => {
    expect(storeUpdateState('1.3.0', { latest: '1.3.0', minimum: '1.2.0' })).toBeNull();
    expect(storeUpdateState('1.4.0', { latest: '1.3.0' })).toBeNull();
    expect(storeUpdateState('1.2.0', { latest: null, minimum: null })).toBeNull();
    expect(storeUpdateState('1.2.0', null)).toBeNull();
  });
});
