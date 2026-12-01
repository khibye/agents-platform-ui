import { X } from 'lucide-react';
import { useLocale } from '../../../../i18n';
import { Icon } from '../../../../ui/controls/icon/button';
import { EditControls } from './edit-controls';

export function QueueActions({ item, state, commands }) {
  const { t } = useLocale();
  if (state === 'approval') return null;
  return (
    <div className="queueActions">
      <EditControls
        item={item}
        draft={commands.draft}
        steer={commands.steer}
        steerable={state === 'running' || state === 'stopped'}
      />
      <Icon
        icon={X}
        label={t('common:actions.remove')}
        click={() => commands.queue({ action: 'remove', id: item.id })}
      />
    </div>
  );
}
