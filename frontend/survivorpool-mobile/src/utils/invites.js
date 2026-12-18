// Invite links and QR codes (Michael, 2026-12-18): a pub shares a QR code,
// people scan it, get the app if they need it, and join the pool.
//
// A QR code holds https://<API host>/join/<CODE>. The same code can reach the
// app three ways: the link itself (app installed), the Play Store install
// referrer "invite=<CODE>" (Android, after installing), or the link copied by
// the landing page (iOS, after installing). See backend/app/routers/invite_router.py.

const CODE = /^[0-9A-Za-z]{4,12}$/;

const clean = (code) => (code && CODE.test(code) ? code.toUpperCase() : null);

// The invite code in a link, scheme URL or install referrer, or null.
export const inviteCodeFrom = (text) => {
  if (!text || typeof text !== 'string') return null;
  const value = text.trim();

  // https://host/join/CODE, survivorpool://join/CODE
  const link = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*\/?join\/([^/?#]+)\/?(?:[?#].*)?$/i.exec(value);
  if (link) return clean(link[1]);
  const scheme = /^survivorpool:\/\/join\/([^/?#]+)\/?$/i.exec(value);
  if (scheme) return clean(scheme[1]);

  // Install referrer: "invite=CODE", possibly among utm_ parameters.
  if (!value.includes('://')) {
    const match = value.split('&').map((part) => part.split('=')).find(([key]) => key === 'invite');
    if (match) return clean(decodeURIComponent(match[1] ?? ''));
  }
  return null;
};

// The link a pool's QR code holds.
export const inviteLink = (code, apiBaseUrl) => `${String(apiBaseUrl).replace(/\/+$/, '')}/join/${String(code).toUpperCase()}`;

// "Points · Premier League · 24 players" for the join screen.
export const inviteMeta = ({ format, competition, players }) =>
  [format === 'survivor' ? 'Survivor' : 'Points', competition, `${players} ${players === 1 ? 'player' : 'players'}`]
    .filter(Boolean)
    .join(' · ');
