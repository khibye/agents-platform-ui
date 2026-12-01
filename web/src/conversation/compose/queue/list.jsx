import { QueueDelivery } from '../../../chat/composer/overflow/queue/delivery';
import { QueueList } from '../../../chat/composer/overflow/QueueList';
import { QueueAnnouncement } from './announcement';
import { QueueActions } from './actions/controls';
import { useReorder } from './reorder/use-reorder';
import { QueueRow } from './row';

export function Queue({ chat, commands }) {
  const { editing } = commands.draft;
  const rows = chat.queue.filter((item) => item.id !== editing);
  const reorder = useReorder(chat, rows, editing, commands.queue);
  if (!chat.queue.length && !chat.queuePaused) return null;
  const toggle = () => commands.queue({ action: chat.queuePaused ? 'resume' : 'pause' });
  const delivery = chat.state !== 'approval' && (
    <QueueDelivery paused={chat.queuePaused} toggle={toggle} />
  );
  return (
    <>
      <QueueAnnouncement position={reorder.position} total={rows.length} />
      <QueueList count={chat.queue.length} paused={chat.queuePaused} delivery={delivery}>
        {rows.map((item) => (
          <QueueRow key={item.id} item={item} reorder={reorder.grip(item.id)}>
            <QueueActions item={item} state={chat.state} commands={commands} />
          </QueueRow>
        ))}
      </QueueList>
    </>
  );
}
