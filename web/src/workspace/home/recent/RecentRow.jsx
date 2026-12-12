import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { useWorkspace } from '../../../shell/state/context';
import { AgentAvatar } from '../../../ui/icons/agent-avatar/AgentAvatar';
import { useLocale } from '../../../i18n';
import { ListTitle } from '../../../ui/titles/list/ListTitle.jsx';

export function RecentRow({ rowRef, chat, select }) {
  const { formatDate, locale } = useLocale();
  const { session } = useWorkspace();
  const agent = session.agents.find(item => item.id === chat.agentId);
  const updated = chat.lastMessageAt && new Date(chat.lastMessageAt);
  return (
    <button ref={rowRef} className="resumeRow recentChatRow" onClick={() => select(chat.id)}>
      <AgentAvatar image={agent?.image} name={agent?.names?.[locale] || agent?.name} fallback={<MessageCircle />} />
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
