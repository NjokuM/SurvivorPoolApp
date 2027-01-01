// PoolMark's corner by size (design review 2027-01-01): a fixed corner on a
// small box turns it into a circle, and circles are people. `radius` is the
// theme's radius tokens.
export const poolMarkCorner = (size, radius) => (size <= 24 ? radius.sm : size <= 40 ? radius.md : radius.lg);
