import { useState } from 'react';
import { MessageCircle } from 'lucide-react';

export function DeleteConversation({ target, remove, close, t, busy }) {
  const [failed, setFailed] = useState(false);

  async function confirm() {
    if (busy || !target) return;
    setFailed(false);
    if (!(await remove(target, true))) setFailed(true);
  }

  return (
    <>
      <p className="deleteTarget" dir="auto">
        <MessageCircle />
        {target?.title || t('chat:thread.unavailable')}
      </p>
      <p className="deleteNote" id="delete-conversation-description">
        {t('chat:delete.explanation')}
      </p>
      <div className="confirmButtons" aria-busy={busy}>
        <button className="taskButton" data-tone="quiet" data-cancel aria-disabled={busy} onClick={close}>
          {t('common:actions.cancel')}
        </button>
        <button className="taskButton" data-tone="danger" aria-disabled={busy || !target} onClick={confirm}>
          {t('chat:actions.delete')}
        </button>
      </div>
      {busy && <p role="status">{t('chat:management.deletePending')}</p>}
      {failed && <p role="alert">{t('chat:management.deleteFailed')}</p>}
    </>
  );
}
