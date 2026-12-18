import { inviteCodeFrom, inviteLink, inviteMeta } from '../src/utils/invites';

describe('inviteCodeFrom', () => {
  it('reads the code from a scanned QR link', () => {
    expect(inviteCodeFrom('https://survivorpoolapp-production.up.railway.app/join/9ec60a')).toBe('9EC60A');
    expect(inviteCodeFrom('https://survivorpoolapp-production.up.railway.app/join/9EC60A/')).toBe('9EC60A');
    expect(inviteCodeFrom('https://example.com/join/9EC60A?utm_source=qr')).toBe('9EC60A');
  });

  it('reads the app scheme link', () => {
    expect(inviteCodeFrom('survivorpool://join/9EC60A')).toBe('9EC60A');
  });

  it('reads the Play Store install referrer', () => {
    expect(inviteCodeFrom('invite=9EC60A')).toBe('9EC60A');
    expect(inviteCodeFrom('utm_source=google-play&invite=9ec60a&utm_medium=organic')).toBe('9EC60A');
  });

  it('ignores anything that isn’t an invite', () => {
    expect(inviteCodeFrom(null)).toBeNull();
    expect(inviteCodeFrom('')).toBeNull();
    expect(inviteCodeFrom('https://survivorpoolapp-production.up.railway.app/')).toBeNull();
    expect(inviteCodeFrom('https://news.example.com/join-the-club')).toBeNull();
    expect(inviteCodeFrom('utm_source=google-play&utm_medium=organic')).toBeNull();
    expect(inviteCodeFrom('https://example.com/join/<script>')).toBeNull();
    expect(inviteCodeFrom('Hello there')).toBeNull();
  });
});

describe('inviteLink', () => {
  it('builds the link the QR code holds from the API host', () => {
    expect(inviteLink('9ec60a', 'https://survivorpoolapp-production.up.railway.app')).toBe(
      'https://survivorpoolapp-production.up.railway.app/join/9EC60A'
    );
    expect(inviteLink('9EC60A', 'https://survivorpoolapp-production.up.railway.app/')).toBe(
      'https://survivorpoolapp-production.up.railway.app/join/9EC60A'
    );
  });
});

describe('inviteMeta', () => {
  it('words the pool preview line', () => {
    expect(inviteMeta({ format: 'points', competition: 'Premier League', players: 24 })).toBe(
      'Points · Premier League · 24 players'
    );
    expect(inviteMeta({ format: 'survivor', competition: null, players: 1 })).toBe('Survivor · 1 player');
  });
});
