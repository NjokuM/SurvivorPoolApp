// Survivor format icon (design-system.md section 4.5): Phosphor's Shield with
// Phosphor's Heart scaled inside it.
import { memo } from 'react';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';
import { useMaskId } from './useMaskId';

const SHIELD = 'M216 56v56c0 96-88 120-88 120s-88-24-88-120V56a8 8 0 0 1 8-8h160a8 8 0 0 1 8 8Z';
const HEART =
  'M232 102c0 66-104 122-104 122S24 168 24 102a54 54 0 0 1 54-54c22.59 0 41.94 12.31 50 32 8.06-19.69 27.41-32 50-32a54 54 0 0 1 54 54Z';
const HEART_TRANSFORM = 'translate(68.93 69.85) scale(0.4615)';
const MASK_BLACK = 'black';
const MASK_WHITE = 'white';

function ShieldHeartIcon({
  size = 24,
  color = 'currentColor',
  weight = 'regular',
  duotoneColor,
  duotoneOpacity = 0.2,
  style,
  ...rest
}) {
  const maskId = useMaskId('shieldheart');
  const isBold = weight === 'bold';
  const shieldStroke = isBold ? 24 : 16;
  // Inside the 0.4615 scale, so these render at 16 / 24 units.
  const heartStroke = isBold ? 52 : 34.67;
  const round = { strokeLinecap: 'round', strokeLinejoin: 'round' };

  if (weight === 'fill') {
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
        <Defs>
          <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
            <Rect x="0" y="0" width="256" height="256" fill={MASK_WHITE} />
            <G transform={HEART_TRANSFORM}>
              <Path d={HEART} fill={MASK_BLACK} stroke={MASK_BLACK} strokeWidth={34.67} {...round} />
            </G>
          </Mask>
        </Defs>
        <G mask={`url(#${maskId})`}>
          <Path d={SHIELD} fill={color} stroke={color} strokeWidth={16} {...round} />
        </G>
      </Svg>
    );
  }

  const isDuotone = weight === 'duotone';
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
      {isDuotone && <Path d={SHIELD} fill={duotoneColor ?? color} opacity={duotoneOpacity} />}
      <Path d={SHIELD} fill="none" stroke={color} strokeWidth={shieldStroke} {...round} />
      <G transform={HEART_TRANSFORM}>
        <Path
          d={HEART}
          fill={isDuotone ? color : 'none'}
          stroke={color}
          strokeWidth={heartStroke}
          {...round}
        />
      </G>
    </Svg>
  );
}

export default memo(ShieldHeartIcon);
