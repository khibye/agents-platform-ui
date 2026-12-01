import { GripVertical } from 'lucide-react';
import { useLocale } from '../../../../i18n';

export function QueueGrip({ reorder }) {
  const { t } = useLocale();
  const { disabled, source, position, onClick, onKeyDown, onPointerDown } = reorder;
  return (
    <button
      type="button"
      className="queueGrip"
      disabled={disabled}
      aria-pressed={source}
      aria-label={t('chat:queue.reorderLabel', { position })}
      aria-description={t('chat:queue.reorderHelp')}
      data-hint={disabled || source ? undefined : t('chat:queue.reorderHelp')}
      {...{ onClick, onKeyDown, onPointerDown }}
    >
      <GripVertical size={16} aria-hidden="true" />
    </button>
  );
}
