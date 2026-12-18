import { useId } from 'react';

// SVG mask ids must be unique per rendered icon and safe inside url(#...).
export function useMaskId(prefix) {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}
