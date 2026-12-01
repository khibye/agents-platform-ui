import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLocale } from '../../../../i18n';

interface Props {
  position: number;
  page: (direction: number) => void;
}

export function QueuePaging({ position, page }: Props) {
  const { t } = useLocale();
  const earlier = t('workspace:reader.earlier');
  const later = t('workspace:reader.later');
  return (
    <div className="queuePaging">
      <button
        type="button"
        aria-label={earlier}
        data-hint={earlier}
        disabled={position < 0.01}
        onClick={() => page(-1)}
      >
        <ChevronUp aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={later}
        data-hint={later}
        disabled={position > 0.99}
        onClick={() => page(1)}
      >
        <ChevronDown aria-hidden="true" />
      </button>
    </div>
  );
}
