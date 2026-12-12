import { useLayoutEffect, useRef, useState } from 'react';
import { useManagementNotice } from './use-notice';

const messages = {
  archive: {
    pending: 'chat:management.archivePending',
    done: 'chat:management.archiveDone',
    failed: 'chat:management.archiveFailed',
  },
  delete: { done: 'chat:management.deleteDone' },
  restore: {
    pending: 'chat:management.restorePending',
    done: 'chat:management.restoreDone',
    failed: 'chat:management.restoreFailed',
  },
};

export function useConversationManagement(session, route, chats) {
  const current = useRef({ route, chats });
  const pending = useRef(null);
  const [operation, setOperation] = useState(null);
  const [notice, setNotice] = useManagementNotice();
  useLayoutEffect(() => {
    current.current = { route, chats };
  }, [route, chats]);

  async function change(chat, action, undo = false) {
    if (!chat || pending.current) return false;
    const active = { id: chat.id, action, undo };
    pending.current = active;
    setOperation(active);
    setNotice(null);
    const task = () => action === 'delete'
      ? session.remove(chat)
      : session.metadata(chat, { archived: action === 'archive' });
    const success = await session.guarded(chat.id, task, undefined, () => {});
    pending.current = null;
    setOperation(null);
    if (success || action === 'archive' || undo) {
      const key = messages[action][success ? 'done' : 'failed'];
      const undoId = (success && action === 'archive') || (!success && undo) ? chat.id : null;
      setNotice({ key, error: !success, undoId });
    }
    if (success && !undo && sameView(route, current.current.route)) {
      finish(current.current.route, current.current.chats, active);
    }
    return success;
  }

  const undoChat = chats.find((chat) => chat.id === notice?.undoId && chat.archived);
  const bannerAction = operation?.action === 'archive' || operation?.undo ? operation.action : null;
  return {
    operation,
    notice: bannerAction ? { key: messages[bannerAction].pending, pending: true } : notice,
    undoArchive: undoChat ? () => change(undoChat, 'restore', true) : null,
    dismissNotice: () => setNotice(null),
    remove: (chat, deleting = false) => change(chat, deleting ? 'delete' : 'archive'),
    restore: (chat) => change(chat, 'restore'),
  };
}

function sameView(previous, next) {
  return previous.area === next.area && previous.id === next.id
    && previous.modal === next.modal && previous.target === next.target;
}

function finish(route, chats, { id, action }) {
  if (action === 'restore') {
    route.select(id);
    return;
  }
  if (action === 'delete') route.close();
  if (id !== route.id) return;
  const next = chats.find((other) => other.id !== id && !other.archived);
  if (next) route.select(next.id);
  else route.nav('Workspace');
}
