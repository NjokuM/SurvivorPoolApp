// Points format icon (Michael, 2026-12-16): a scoreboard showing "+3", the
// points for a win. Drawn to Phosphor's grid and stroke so it sits with the
// rest of the set (it pairs with Phosphor's Heartbeat for Survivor).
import { memo } from 'react';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';
import { useMaskId } from './useMaskId';

const BOARD = { x: 32, y: 56, width: 192, height: 144, rx: 24 };
const PLUS = 'M76 128 H116 M96 108 V148';
const THREE = 'M142 96 H182 L158 124 C176 122 188 134 186 150 C184 166 166 174 150 168 C145 166 141 163 138 159';
const MASK_BLACK = 'black';
const MASK_WHITE = 'white';

function PointsIcon({
  size = 24,
  color = 'currentColor',
  weight = 'regular',
  duotoneColor,
  duotoneOpacity = 0.2,
  style,
  ...rest
}) {
  const maskId = useMaskId('points');
  const round = { strokeLinecap: 'round', strokeLinejoin: 'round' };
  const stroke = weight === 'bold' ? 24 : weight === 'light' ? 12 : weight === 'thin' ? 8 : 16;

  if (weight === 'fill') {
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
        <Defs>
          <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
            <Rect x="0" y="0" width="256" height="256" fill={MASK_WHITE} />
            <Path d={PLUS} fill="none" stroke={MASK_BLACK} strokeWidth={16} {...round} />
            <Path d={THREE} fill="none" stroke={MASK_BLACK} strokeWidth={16} {...round} />
          </Mask>
        </Defs>
        <G mask={`url(#${maskId})`}>
          <Rect {...BOARD} fill={color} stroke={color} strokeWidth={16} />
        </G>
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
      {weight === 'duotone' && <Rect {...BOARD} fill={duotoneColor ?? color} opacity={duotoneOpacity} />}
      <G fill="none" stroke={color} strokeWidth={stroke} {...round}>
        <Rect {...BOARD} />
        <Path d={PLUS} />
        <Path d={THREE} />
      </G>
    </Svg>
  );
}

export default memo(PointsIcon);
