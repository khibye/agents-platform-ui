import { conversationOptions } from './conversation/options';
import { useConversationManagement } from './conversation/use-management';
import { useMemo, useState } from 'react';
import { draft } from '../../services/chat/schema/snapshot';

export function useConversations(session, route, t) {
  const { id, select } = route;
  const [draftAgent, pickAgent] = useState(null),
    [draftTitle, setDraftTitle] = useState(null);
  const [instance, newInstance] = useState(0);
  const chats = useMemo(
    () => [...session.chats].sort((a, b) => b.lastMessageAt - a.lastMessageAt),
    [session.chats],
  );
  const draftId = draftAgent || session.agents.find((a) => a.available)?.id;
  function start(chosen) {
    newInstance((previous) => previous + 1);
    pickAgent(chosen.id);
    setDraftTitle(null);
    select('draft');
  }
  const thread =
    id === 'draft' && draftId
      ? { ...draft(draftId), instance, title: draftTitle || '' }
      : chats.find((c) => c.id === id);
  const agent = thread && session.agents.find((a) => a.id === thread.agentId);
  const management = useConversationManagement(session, route, chats);
  async function rename(chat, title) {
    if (chat.id === 'draft') {
      setDraftTitle(title);
      return true;
    }
    return session.guarded(chat.id, () => session.metadata(chat, { title }));
  }
  const options = (chat, fromList = false) => conversationOptions(chat, fromList, route, t, { ...management, unfile: () => session.moveChat(chat, null) });
  return { chats, agent, thread, start, rename, options, ...management };
}
