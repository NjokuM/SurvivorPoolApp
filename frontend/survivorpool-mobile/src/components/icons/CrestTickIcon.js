// Pick / Pick tab / app mark (design-system.md section 4.5): a football crest
// (flat top, straight sides, pointed base) with a tick. Deliberately not
// Phosphor's ShieldCheck, which means "secure".
import { memo } from 'react';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';
import { useMaskId } from './useMaskId';

const CREST = 'M48 40 H208 V136 L128 232 L48 136 Z';
const TICK = 'M86 130 L114 158 L170 102';
const MASK_BLACK = 'black';
const MASK_WHITE = 'white';

function CrestTickIcon({
  size = 24,
  color = 'currentColor',
  weight = 'regular',
  duotoneColor,
  duotoneOpacity = 0.2,
  style,
  ...rest
}) {
  const maskId = useMaskId('cresttick');
  const round = { strokeLinecap: 'round', strokeLinejoin: 'round' };

  if (weight === 'fill') {
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
        <Defs>
          <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
            <Rect x="0" y="0" width="256" height="256" fill={MASK_WHITE} />
            <Path d={TICK} fill="none" stroke={MASK_BLACK} strokeWidth={16} {...round} />
          </Mask>
        </Defs>
        <G mask={`url(#${maskId})`}>
          <Path d={CREST} fill={color} stroke={color} strokeWidth={16} {...round} />
        </G>
      </Svg>
    );
  }

  const stroke = weight === 'bold' ? 24 : 16;
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
      {weight === 'duotone' && <Path d={CREST} fill={duotoneColor ?? color} opacity={duotoneOpacity} />}
      <Path d={CREST} fill="none" stroke={color} strokeWidth={stroke} {...round} />
      <Path d={TICK} fill="none" stroke={color} strokeWidth={stroke} {...round} />
    </Svg>
  );
}

export default memo(CrestTickIcon);
