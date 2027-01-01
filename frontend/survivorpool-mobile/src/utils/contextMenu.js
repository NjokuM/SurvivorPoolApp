// Where ContextMenu puts its list (Michael, 2027-01-01): under the held item
// if it fits above the home indicator, else above it, else pinned to the
// bottom edge (a very tall item). Kept to the screen's gutters sideways (or to the item's edge, if it's wider).
// `scale` is the held item's lift: it grows around its centre, so the menu
// lines up with where the item looks, not its unscaled rect.
// `align` 'center' puts it under the middle of a centred button.
export const menuPosition = ({ anchor, menuHeight, menuWidth, window, insets, gutter, gap, scale = 1, align = 'left' }) => {
  const growX = (anchor.width * (scale - 1)) / 2;
  const growY = (anchor.height * (scale - 1)) / 2;
  const below = anchor.y + anchor.height + growY + gap;
  const bottomLimit = window.height - insets.bottom - gutter;
  let top;
  if (below + menuHeight <= bottomLimit) top = below;
  else if (anchor.y - growY - gap - menuHeight >= insets.top + gutter) top = anchor.y - growY - gap - menuHeight;
  else top = bottomLimit - menuHeight;
  // Aligned with the item's left edge as it looks; inside the gutters,
  // unless the item itself reaches past them (a lifted full-width card).
  const visualLeft = align === 'center' ? anchor.x + anchor.width / 2 - menuWidth / 2 : anchor.x - growX;
  const minLeft = Math.min(gutter, Math.max(0, visualLeft));
  const left = Math.max(minLeft, Math.min(visualLeft, window.width - gutter - menuWidth));
  return { top, left, above: top < anchor.y };
};
