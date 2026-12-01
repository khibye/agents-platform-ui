import { useRef, type ReactNode } from 'react';
import { QueueHeading } from './queue/heading';
import { QueuePaging } from './queue/paging';
import { useLocale } from '../../../i18n';
import { scrollBehavior } from '../../scroll/metrics';
import { useScrollRange } from '../../scroll/use-scroll-range';

interface Props {
  count: number;
  paused: boolean;
  delivery: ReactNode;
  children: ReactNode;
}

export function QueueList({ count, paused, delivery, children }: Props) {
  const { t } = useLocale();
  const list = useRef<HTMLDivElement>(null);
  const { fraction, position } = useScrollRange(list, children);
  function page(direction: number) {
    const queue = list.current;
    if (queue)
      queue.scrollBy({
        top: direction * queue.clientHeight * 0.8,
        behavior: scrollBehavior(),
      });
  }
  return (
    <section className="queueFrame" aria-label={t('chat:queue.count', { count })}>
      <QueueHeading count={count} paused={paused} delivery={delivery}>
        {fraction < 0.995 && <QueuePaging position={position} page={page} />}
      </QueueHeading>
      <div className="queue" ref={list}>
        {children}
      </div>
    </section>
  );
}
