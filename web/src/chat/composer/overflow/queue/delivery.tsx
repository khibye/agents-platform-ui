import { Pause, Play } from 'lucide-react';
import { useLocale } from '../../../../i18n';

export function QueueDelivery({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  const { t } = useLocale();
  const label = t(paused ? 'chat:queue.resume' : 'chat:queue.pause');
  const Symbol = paused ? Play : Pause;
  return (
    <button type="button" className="ico" onClick={toggle} aria-label={label} data-hint={label}>
      <Symbol aria-hidden="true" />
    </button>
  );
}
