import React from 'react';
import { MessageCircle } from 'lucide-react';
export function DeleteConversation({ target, remove, close, t }) {
  return (
    <>
      <p className="deleteTarget" dir="auto">
        <MessageCircle />
        {target?.title || t('chat:thread.unavailable')}
      </p>
      <p className="deleteNote" id="delete-conversation-description">
        {t('chat:delete.explanation')}
      </p>
      <div className="confirmButtons">
        <button data-cancel onClick={close}>
          {t('common:actions.cancel')}
        </button>
        <button className="destructive" disabled={!target} onClick={() => remove(target, true)}>
          {t('chat:actions.delete')}
        </button>
      </div>
    </>
  );
}
