// Where ContextMenu puts its list (Michael, 2027-01-01): under the held item
// if it fits above the home indicator, else above it, else pinned to the
// bottom edge (a very tall item). Kept to the screen's gutters sideways.
export const menuPosition = ({ anchor, menuHeight, menuWidth, window, insets, gutter, gap }) => {
  const below = anchor.y + anchor.height + gap;
  const bottomLimit = window.height - insets.bottom - gutter;
  let top;
  if (below + menuHeight <= bottomLimit) top = below;
  else if (anchor.y - gap - menuHeight >= insets.top + gutter) top = anchor.y - gap - menuHeight;
  else top = bottomLimit - menuHeight;
  const left = Math.max(gutter, Math.min(anchor.x, window.width - gutter - menuWidth));
  return { top, left, above: top < anchor.y };
};
