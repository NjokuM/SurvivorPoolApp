// Version maths for the "Update available" prompt (Michael, 2026-12-22).
// No React Native imports, so it's unit-tested on its own.

// "1.10.0" > "1.9.2". Missing parts count as 0; anything that isn't a
// version compares as equal, so a bad value never blocks anyone.
export const compareVersions = (a, b) => {
  const parse = (v) => (typeof v === 'string' && /^\d+(\.\d+)*$/.test(v.trim()) ? v.trim().split('.').map(Number) : null);
  const x = parse(a);
  const y = parse(b);
  if (!x || !y) return 0;
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
};

// 'required' | 'available' | null for the installed version against the
// server's { latest, minimum } for this platform.
export const storeUpdateState = (installed, info) => {
  if (!installed || !info) return null;
  if (info.minimum && compareVersions(installed, info.minimum) < 0) return 'required';
  if (info.latest && compareVersions(installed, info.latest) < 0) return 'available';
  return null;
};
