import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { ListTitle } from '../../../ui/titles/list/ListTitle.jsx';

export function RecentRow({ rowRef, chat, select }) {
  const { formatDate } = useLocale();
  const updated = chat.lastMessageAt && new Date(chat.lastMessageAt);
  return (
    <button ref={rowRef} className="resumeRow" onClick={() => select(chat.id)}>
      <MessageCircle />
      <ListTitle title={chat.title} />
      {updated ? (
        <time className="lastVisited" dateTime={updated.toISOString()}>
          {formatDate(updated, {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </time>
      ) : null}
      <ArrowUpRight />
    </button>
  );
}
