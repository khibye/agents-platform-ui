import { AnimatedCount } from '../../../../ui/motion/count/AnimatedCount';
import type { ReactNode } from 'react';
import { ListOrdered } from 'lucide-react';
import { useLocale } from '../../../../i18n';

interface Props {
  count: number;
  paused: boolean;
  delivery: ReactNode;
  children: ReactNode;
}

export function QueueHeading({ count, paused, delivery, children }: Props) {
  const { t } = useLocale();
  return (
    <div className="queueLabel">
      <div className="queueHeading">
        <ListOrdered aria-hidden="true" />
        {t(paused ? 'chat:queue.paused' : 'chat:queue.label')}
        <span className="queueCount"><AnimatedCount value={count} /></span>
        {delivery}
      </div>
      {children}
    </div>
  );
}
