import { ShieldCheck, ChevronRight } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function Approvals({ chats, select }) {
  const { t } = useLocale();
  const awaiting = chats.filter((chat) => chat.state === 'approval' && !chat.archived);
  if (!awaiting.length) return <p>{t('workspace:status.noApprovals')}</p>;
  return awaiting.map((chat) => (
    <button className="hubrow" key={chat.id} onClick={() => select(chat.id)}>
      <ShieldCheck />
      {chat.title}
      <ChevronRight />
    </button>
  ));
}
