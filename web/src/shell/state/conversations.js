import { conversationOptions } from './conversation/options';
import { useState } from 'react';
import { draft } from '../../services/chat/schema/snapshot';

export function useConversations(session, route, t) {
  const { id, close, select, nav } = route;
  const [draftAgent, pickAgent] = useState(null),
    [draftTitle, setDraftTitle] = useState(null);
  const [instance, newInstance] = useState(0);
  const chats = [...session.chats].sort((a, b) => b.lastMessageAt - a.lastMessageAt);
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
  async function remove(chat, deleting = false) {
    if (!chat) return;
    const task = () =>
      deleting ? session.remove(chat) : session.metadata(chat, { archived: true });
    if (!(await session.guarded(chat.id, task))) return;
    close();
    if (chat.id !== id) return;
    const next = chats.find((other) => other.id !== id && !other.archived);
    if (next) select(next.id);
    else nav('Workspace');
  }
  async function rename(chat, title) {
    if (chat.id === 'draft') {
      setDraftTitle(title);
      return true;
    }
    return session.guarded(chat.id, () => session.metadata(chat, { title }));
  }
  async function restore(chat) {
    if (await session.guarded(chat.id, () => session.metadata(chat, { archived: false })))
      select(chat.id);
  }
  const options = (chat, fromList = false) => conversationOptions(chat, fromList, route, t, remove);
  return { chats, agent, thread, start, rename, restore, remove, options };
}
