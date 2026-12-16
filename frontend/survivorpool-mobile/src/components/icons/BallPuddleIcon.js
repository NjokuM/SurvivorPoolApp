// Pick tab / app mark (Michael, 2026-12-16): a line tracing of the app
// icon, a football sitting in a pool. The ball is Phosphor's SoccerBall
// (same stroke style as every other icon), scaled down and sunk into a
// puddle drawn to match, with one drop.
import { memo } from 'react';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';
import SoccerBall from 'phosphor-react-native/src/defs/SoccerBall';
import { useMaskId } from './useMaskId';

// The ball: Phosphor's 104-radius ball scaled to 80, centred at (128, 112).
const BALL_SCALE = 0.77;
const BALL_TRANSFORM = `translate(${128 - 128 * BALL_SCALE} ${112 - 128 * BALL_SCALE}) scale(${BALL_SCALE})`;
// The puddle: an open ring whose back is hidden behind the ball.
const PUDDLE = 'M56 186 C26 190 22 212 50 220 C94 232 162 234 206 220 C234 211 230 190 200 186';
const PUDDLE_FILL = 'M56 180 C20 184 14 214 48 225 C94 238 162 240 208 225 C240 214 236 184 200 180 Z';
const DROP = { cx: 230, cy: 240, r: 9 };
const MASK_BLACK = 'black';
const MASK_WHITE = 'white';

function BallPuddleIcon({
  size = 24,
  color = 'currentColor',
  weight = 'regular',
  duotoneColor,
  duotoneOpacity = 0.2,
  style,
  ...rest
}) {
  const maskId = useMaskId('ballpuddle');
  const ballWeight = SoccerBall.has(weight) ? weight : 'regular';
  const ball = SoccerBall.get(ballWeight);
  const stroke = weight === 'bold' ? 18 : weight === 'light' || weight === 'thin' ? 10 : 13;
  const fill = weight === 'fill';

  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={style} {...rest}>
      <Defs>
        <Mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
          <Rect x="0" y="0" width="256" height="256" fill={MASK_WHITE} />
          {/* Keep a gap round the ball so the puddle reads as behind it */}
          <Circle cx="128" cy="112" r={fill ? 88 : 92} fill={MASK_BLACK} />
        </Mask>
      </Defs>
      <G mask={`url(#${maskId})`}>
        {fill ? (
          <Path d={PUDDLE_FILL} fill={color} />
        ) : (
          <Path d={PUDDLE} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
        )}
      </G>
      <Circle cx={DROP.cx} cy={DROP.cy} r={DROP.r} fill={color} />
      <G transform={BALL_TRANSFORM} fill={color}>
        {typeof ball === 'function' ? ball({ duotoneColor: duotoneColor ?? color, duotoneOpacity }) : ball}
      </G>
    </Svg>
  );
}

export default memo(BallPuddleIcon);
