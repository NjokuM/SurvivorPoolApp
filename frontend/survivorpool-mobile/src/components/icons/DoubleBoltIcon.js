// Double week icon (design-system.md section 4.5): two bolts built from
// Phosphor's Lightning centreline. The rear bolt is drawn through a mask that
// keeps a clean gap around the front bolt at every weight.
import { memo } from 'react';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';
import { useMaskId } from './useMaskId';

const FRONT = 'M62 240 L75 176 L24 157 L114 61 L101 125 L152 144 Z';
const REAR = 'M165 150 L174 102 L136 88 L203 16 L194 64 L232 78 Z';
const MASK_BLACK = 'black';
const MASK_WHITE = 'white';

function DoubleBoltIcon({
  size = 24,
  color = 'currentColor',
  weight = 'regular',
  duotoneColor,
  duotoneOpacity = 0.2,
  style,
  ...rest
}) {
  const maskId = useMaskId('doublebolt');
  const stroke = weight === 'bold' ? 24 : 16;
  const gap = weight === 'bold' ? 56 : 48;
  const line = {
    stroke: color,
    strokeWidth: stroke,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
      <Defs>
        <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
          <Rect x="0" y="0" width="256" height="256" fill={MASK_WHITE} />
          <Path
            d={FRONT}
            fill={MASK_BLACK}
            stroke={MASK_BLACK}
            strokeWidth={gap}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Mask>
      </Defs>
      {weight === 'duotone' && (
        <Path d={FRONT} fill={duotoneColor ?? color} opacity={duotoneOpacity} />
      )}
      <G mask={`url(#${maskId})`}>
        <Path d={REAR} fill="none" {...line} />
      </G>
      <Path d={FRONT} fill={weight === 'fill' ? color : 'none'} {...line} />
    </Svg>
  );
}

export default memo(DoubleBoltIcon);
