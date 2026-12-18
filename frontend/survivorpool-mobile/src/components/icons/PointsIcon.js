// Points format icon: a podium with a ball on top (Michael, 2026-12-18,
// option I from the icon options page - "the podium icon... for the points
// pool"). Replaces the "+3" scoreboard. Drawn to Phosphor's 256 grid and
// stroke so it sits with the rest of the set (it pairs with Phosphor's
// Heartbeat for Survivor).
import { memo } from 'react';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';
import { useMaskId } from './useMaskId';

// Podium: 2nd on the left, 1st in the middle, 3rd on the right, on a base line.
const PODIUM = 'M96 220 V132 H160 V220 M32 220 V168 H96 M160 220 V188 H224 V220 M24 220 H232';
// The blocks as filled shapes, for the duotone tint and the fill weight.
const BLOCKS = [
  { x: 32, y: 168, width: 64, height: 52 },
  { x: 96, y: 132, width: 64, height: 88 },
  { x: 160, y: 188, width: 64, height: 32 },
];
const STEP_LINES = 'M96 168 V220 M160 188 V220';
// The ball on the top step: rim, centre pentagon, seams out to the rim.
const BALL = { cx: 128, cy: 72, r: 40 };
const PENTAGON = 'M128 56 L143.2 67.1 L137.4 84.9 L118.6 84.9 L112.8 67.1 Z';
const SEAMS = 'M128 56 L128 32 M143.2 67.1 L166 59.6 M137.4 84.9 L151.5 104.4 M118.6 84.9 L104.5 104.4 M112.8 67.1 L90 59.6';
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
  // The ball is drawn a touch lighter than the podium so its detail stays
  // open at small sizes.
  const ballStroke = stroke * 0.875;

  if (weight === 'fill') {
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
        <Defs>
          <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
            <Rect x="0" y="0" width="256" height="256" fill={MASK_WHITE} />
            <Path d={SEAMS} fill="none" stroke={MASK_BLACK} strokeWidth={10} {...round} />
            <Path d={PENTAGON} fill={MASK_BLACK} />
            <Path d={STEP_LINES} fill="none" stroke={MASK_BLACK} strokeWidth={10} />
          </Mask>
        </Defs>
        <G mask={`url(#${maskId})`} fill={color}>
          <Circle {...BALL} r={BALL.r + 7} />
          {BLOCKS.map((b) => (
            <Rect key={b.x} {...b} />
          ))}
        </G>
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
      {weight === 'duotone' && (
        <G fill={duotoneColor ?? color} opacity={duotoneOpacity}>
          {BLOCKS.map((b) => (
            <Rect key={b.x} {...b} />
          ))}
        </G>
      )}
      <G fill="none" stroke={color} {...round}>
        <Path d={PODIUM} strokeWidth={stroke} />
        <Circle {...BALL} strokeWidth={ballStroke} />
        <Path d={SEAMS} strokeWidth={stroke * 0.65} />
      </G>
      <Path d={PENTAGON} fill={color} stroke={color} strokeWidth={stroke * 0.5} {...round} />
    </Svg>
  );
}

export default memo(PointsIcon);
