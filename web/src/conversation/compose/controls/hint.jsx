import React from 'react';
import { X } from 'lucide-react';
export function DraftHint({ editing, busy, t, name, cancel }) {
  if (editing)
    return (
      <small className="writerHint">
        <button
          type="button"
          className="ico"
          aria-label={t('chat:queue.cancelEdit')}
          onClick={cancel}
        >
          <X size={13} />
        </button>
        {t('chat:queue.editing')}
      </small>
    );
  return <small className="writerHint">{busy ? t('chat:queue.followUp') : name}</small>;
}
