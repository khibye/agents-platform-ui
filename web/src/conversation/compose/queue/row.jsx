import { useId } from 'react';
import { QueueGrip } from './reorder/grip';

export function QueueRow({ item, reorder, children }) {
  const messageId = useId();
  return (
    <div
      className="queueRow"
      role="group"
      aria-labelledby={messageId}
      data-queue-id={item.id}
    >
      <QueueGrip reorder={reorder} />
      <span id={messageId} className="queueMessage" dir="auto">
        {item.text}
      </span>
      {children}
    </div>
  );
}
