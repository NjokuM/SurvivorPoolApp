// The app's one icon component (design-system.md sections 4 and 7.1).
// Screens pass a semantic name: <Icon name="lives" weight="fill" size="sm" />.
// This is the only file that imports from phosphor-react-native, so the icon
// family can change here without touching screens.
//
// Icons are imported one file each so Metro doesn't bundle all of Phosphor.
import { memo } from 'react';
import { Platform } from 'react-native';
import { useTheme } from '../theme';

import { AlarmIcon } from 'phosphor-react-native/src/icons/Alarm';
import { AppleLogoIcon } from 'phosphor-react-native/src/icons/AppleLogo';
import { ArchiveIcon } from 'phosphor-react-native/src/icons/Archive';
import { ArrowCircleUpIcon } from 'phosphor-react-native/src/icons/ArrowCircleUp';
import { ArrowCounterClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowCounterClockwise';
import { BellIcon } from 'phosphor-react-native/src/icons/Bell';
import { CaretDownIcon } from 'phosphor-react-native/src/icons/CaretDown';
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CaretUpIcon } from 'phosphor-react-native/src/icons/CaretUp';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';
import { CircleIcon } from 'phosphor-react-native/src/icons/Circle';
import { CircleDashedIcon } from 'phosphor-react-native/src/icons/CircleDashed';
import { CircleHalfIcon } from 'phosphor-react-native/src/icons/CircleHalf';
import { ClockIcon } from 'phosphor-react-native/src/icons/Clock';
import { ClockCountdownIcon } from 'phosphor-react-native/src/icons/ClockCountdown';
import { CopyIcon } from 'phosphor-react-native/src/icons/Copy';
import { CrownIcon } from 'phosphor-react-native/src/icons/Crown';
import { EnvelopeIcon } from 'phosphor-react-native/src/icons/Envelope';
import { ExportIcon } from 'phosphor-react-native/src/icons/Export';
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye';
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash';
import { FileTextIcon } from 'phosphor-react-native/src/icons/FileText';
import { HeartIcon } from 'phosphor-react-native/src/icons/Heart';
import { HeartBreakIcon } from 'phosphor-react-native/src/icons/HeartBreak';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { InfoIcon } from 'phosphor-react-native/src/icons/Info';
import { LockKeyIcon } from 'phosphor-react-native/src/icons/LockKey';
import { LockSimpleIcon } from 'phosphor-react-native/src/icons/LockSimple';
import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { MinusIcon } from 'phosphor-react-native/src/icons/Minus';
import { MinusCircleIcon } from 'phosphor-react-native/src/icons/MinusCircle';
import { MoonIcon } from 'phosphor-react-native/src/icons/Moon';
import { PasswordIcon } from 'phosphor-react-native/src/icons/Password';
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple';
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus';
import { PlusCircleIcon } from 'phosphor-react-native/src/icons/PlusCircle';
import { ProhibitIcon } from 'phosphor-react-native/src/icons/Prohibit';
import { QuestionIcon } from 'phosphor-react-native/src/icons/Question';
import { PushPinIcon } from 'phosphor-react-native/src/icons/PushPin';
import { PushPinSlashIcon } from 'phosphor-react-native/src/icons/PushPinSlash';
import { CameraIcon } from 'phosphor-react-native/src/icons/Camera';
import { ImageIcon } from 'phosphor-react-native/src/icons/Image';
import { FlagIcon } from 'phosphor-react-native/src/icons/Flag';
import { QrCodeIcon } from 'phosphor-react-native/src/icons/QrCode';
import { RankingIcon } from 'phosphor-react-native/src/icons/Ranking';
import { RepeatIcon } from 'phosphor-react-native/src/icons/Repeat';
import { ShareNetworkIcon } from 'phosphor-react-native/src/icons/ShareNetwork';
import { SignOutIcon } from 'phosphor-react-native/src/icons/SignOut';
import { SoccerBallIcon } from 'phosphor-react-native/src/icons/SoccerBall';
import { SunIcon } from 'phosphor-react-native/src/icons/Sun';
import { TicketIcon } from 'phosphor-react-native/src/icons/Ticket';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { UserCircleIcon } from 'phosphor-react-native/src/icons/UserCircle';
import { UsersThreeIcon } from 'phosphor-react-native/src/icons/UsersThree';
import { WarningIcon } from 'phosphor-react-native/src/icons/Warning';
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle';
import { WifiSlashIcon } from 'phosphor-react-native/src/icons/WifiSlash';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { XCircleIcon } from 'phosphor-react-native/src/icons/XCircle';

import BallPuddleIcon from './icons/BallPuddleIcon';
import DoubleBoltIcon from './icons/DoubleBoltIcon';
import PointsIcon from './icons/PointsIcon';
import { HeartbeatIcon } from 'phosphor-react-native/src/icons/Heartbeat';

// Semantic name -> component, default colour token and duotone colour token
// (inventory in design-system.md 4.4, colours in 4.3). `color` and
// `duotone` are token names from useTheme().colors.
const NEUTRAL = 'textSecondary';
const ICONS = {
  // Game states
  lives: { component: HeartIcon, color: 'lives', duotone: 'lives' },
  lifeLost: { component: HeartBreakIcon, color: 'lives', duotone: 'lives' },
  eliminated: { component: HeartBreakIcon, color: 'lossText', duotone: 'loss' },
  doubleWeek: { component: DoubleBoltIcon, color: 'double', duotone: 'double' },
  win: { component: CheckCircleIcon, color: 'winText', duotone: 'win' },
  draw: { component: MinusCircleIcon, color: 'drawText', duotone: 'draw' },
  loss: { component: XCircleIcon, color: 'lossText', duotone: 'loss' },
  picked: { component: CheckCircleIcon, color: 'winText', duotone: 'win' },
  pickNeeded: { component: CircleDashedIcon, color: 'waiting', duotone: 'waiting' },
  pending: { component: ClockIcon, color: 'waiting', duotone: 'waiting' },
  missed: { component: ProhibitIcon, color: 'lossText', duotone: 'loss' },
  deadline: { component: ClockCountdownIcon, color: NEUTRAL },
  locked: { component: LockSimpleIcon, color: NEUTRAL },
  points: { component: PointsIcon, color: NEUTRAL }, // podium with a ball (Michael, 2026-12-18)
  table: { component: RankingIcon, color: NEUTRAL },
  rankUp: { component: CaretUpIcon, color: 'winText' },
  rankDown: { component: CaretDownIcon, color: 'lossText' },
  rankSame: { component: MinusIcon, color: 'textTertiary' },
  admin: { component: CrownIcon, color: 'brandText' },
  inviteCode: { component: TicketIcon, color: NEUTRAL },
  qrCode: { component: QrCodeIcon, color: NEUTRAL }, // pool invite QR (2026-12-18)
  share: { component: Platform.OS === 'ios' ? ExportIcon : ShareNetworkIcon, color: NEUTRAL },
  copy: { component: CopyIcon, color: NEUTRAL },
  pin: { component: PushPinIcon, color: NEUTRAL }, // pin a pool to Home (2027-01-01); fill when pinned
  report: { component: FlagIcon, color: NEUTRAL }, // report a picture or photo (2027-01-01)
  unpin: { component: PushPinSlashIcon, color: NEUTRAL }, // ContextMenu "Unpin from Home"
  camera: { component: CameraIcon, color: NEUTRAL }, // photo chooser "Take photo"
  photo: { component: ImageIcon, color: NEUTRAL }, // photo chooser "Choose photo"
  removePhoto: { component: TrashIcon, color: NEUTRAL }, // photo chooser "Remove picture/photo"
  survivor: { component: HeartbeatIcon, color: 'lives', duotone: 'lives' }, // a heart that's still beating (Michael, 2026-12-16)
  competition: { component: SoccerBallIcon, color: NEUTRAL },
  players: { component: UsersThreeIcon, color: NEUTRAL },
  timesPerTeam: { component: RepeatIcon, color: NEUTRAL },

  // Tabs
  tabSummary: { component: HouseIcon, color: NEUTRAL },
  tabPick: { component: BallPuddleIcon, color: NEUTRAL }, // traced app icon (Michael, 2026-12-16)
  tabTable: { component: RankingIcon, color: NEUTRAL },
  tabInfo: { component: InfoIcon, color: NEUTRAL },
  tabPools: { component: SoccerBallIcon, color: NEUTRAL },
  tabNewPool: { component: PlusCircleIcon, color: NEUTRAL },
  tabProfile: { component: UserCircleIcon, color: NEUTRAL },

  // Settings rows (white on a brand squircle; the row passes color="onBrand")
  editProfile: { component: UserCircleIcon, color: NEUTRAL },
  changePassword: { component: PasswordIcon, color: NEUTRAL },
  archive: { component: ArchiveIcon, color: NEUTRAL },
  notifications: { component: BellIcon, color: NEUTRAL },
  reminders: { component: AlarmIcon, color: NEUTRAL },
  results: { component: SoccerBallIcon, color: NEUTRAL },
  darkModeOn: { component: MoonIcon, color: NEUTRAL }, // Profile Dark mode row (2026-12-18)
  darkModeOff: { component: SunIcon, color: NEUTRAL },
  appearance: { component: CircleHalfIcon, color: NEUTRAL },
  support: { component: EnvelopeIcon, color: NEUTRAL },
  help: { component: QuestionIcon, color: NEUTRAL },
  terms: { component: FileTextIcon, color: NEUTRAL },
  privacy: { component: LockKeyIcon, color: NEUTRAL },
  signOut: { component: SignOutIcon, color: NEUTRAL },
  deleteAccount: { component: TrashIcon, color: 'dangerText' },

  // Feedback
  success: { component: CheckCircleIcon, color: 'toastSuccess' },
  error: { component: WarningCircleIcon, color: 'toastError' },
  info: { component: InfoIcon, color: 'toastInfo' },
  undo: { component: ArrowCounterClockwiseIcon, color: NEUTRAL },
  warning: { component: WarningIcon, color: 'warning', duotone: 'warning' },
  offline: { component: WifiSlashIcon, color: NEUTRAL },
  appUpdate: { component: ArrowCircleUpIcon, color: 'brandText', duotone: 'brand' }, // "Update available" (2026-12-22)
  errorState: { component: WarningCircleIcon, color: NEUTRAL, duotone: 'warning' },

  // Controls
  back: { component: CaretLeftIcon, color: 'textPrimary' },
  forward: { component: CaretRightIcon, color: 'textTertiary' },
  expand: { component: CaretDownIcon, color: 'textSecondary' }, // collapsible section headers
  close: { component: XIcon, color: 'textPrimary' },
  search: { component: MagnifyingGlassIcon, color: NEUTRAL },
  edit: { component: PencilSimpleIcon, color: NEUTRAL },
  add: { component: PlusIcon, color: NEUTRAL },
  remove: { component: MinusIcon, color: NEUTRAL },
  showPassword: { component: EyeIcon, color: NEUTRAL },
  hidePassword: { component: EyeSlashIcon, color: NEUTRAL },
  selected: { component: CheckIcon, color: 'brandText' },
  // Option rows and cards (create-pool.md 5, 6): fill 24 / regular 24.
  radioOn: { component: CheckCircleIcon, color: 'brandText', duotone: 'brand' },
  radioOff: { component: CircleIcon, color: 'textTertiary' },
  // Create Pool: the chooser row and the success screen (crest tick).
  createPool: { component: BallPuddleIcon, color: NEUTRAL, duotone: 'brand' }, // same as the Pick tab (Michael, 2026-12-16)
  // An inline note beside footnote text (create-pool.md 6).
  note: { component: InfoIcon, color: NEUTRAL },
  signInApple: { component: AppleLogoIcon, color: 'textPrimary' },
};

export const ICON_NAMES = Object.keys(ICONS);

function Icon({
  name,
  size = 'sm',
  weight = 'regular',
  color,
  duotoneColor,
  duotoneOpacity,
  label,
  style,
  testID,
}) {
  const { colors, iconSize } = useTheme();
  const entry = ICONS[name];
  if (!entry) {
    if (__DEV__) console.error(`Icon: unknown name "${name}"`);
    return null;
  }

  // Token names resolve through the theme; anything else (e.g. a colour
  // from the legacy shim) passes through unchanged.
  const resolve = (value) => (value && colors[value] !== undefined ? colors[value] : value);
  const Component = entry.component;
  const px = typeof size === 'number' ? size : iconSize[size] ?? iconSize.sm;
  const a11y = label
    ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: label }
    : { accessible: false, importantForAccessibility: 'no-hide-descendants' };

  return (
    <Component
      size={px}
      weight={weight}
      color={resolve(color ?? entry.color)}
      duotoneColor={resolve(duotoneColor ?? entry.duotone ?? 'brand')}
      duotoneOpacity={duotoneOpacity}
      style={style}
      testID={testID}
      {...a11y}
    />
  );
}

export default memo(Icon);
