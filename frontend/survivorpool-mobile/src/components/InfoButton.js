// InfoButton: the small "i" next to a title. Opens a sheet that explains
// the setting, so the row itself can stay short (Michael, 2026-12-16).
//
// <InfoButton title="Double weeks" body="..." label="About double weeks" />
import IconButton from './IconButton';
import { useConfirmSheet } from './feedback/ConfirmSheetProvider';

export default function InfoButton({ title, body, label, style }) {
  const confirm = useConfirmSheet();
  return (
    <IconButton
      icon="note"
      size="sm"
      placement="inline"
      label={label ?? `About ${title.toLowerCase()}`}
      onPress={() => confirm({ variant: 'info', title, body })}
      style={style}
    />
  );
}
