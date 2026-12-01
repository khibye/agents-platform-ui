import React from 'react';
import { Actions } from '../../../ui/controls/menu/Actions.jsx';
import { EditableTitle } from '../../../ui/titles/heading/EditableTitle.jsx';
import { ListTitle } from '../../../ui/titles/list/ListTitle.jsx';
export function HistoryItem({ chat, t, current, editing, editRow, rename, select, options }) {
  async function save(title) {
    if (await rename(chat, title)) editRow(null);
  }
  return (
    <div className={'historyItem ' + (current ? 'current' : '')}>
      {editing ? (
        <EditableTitle
          as="span"
          editing
          title={chat.title}
          label={t('chat:actions.rename')}
          onCancel={() => editRow(null)}
          onSave={save}
        />
      ) : (
        <button
          className={'thread ' + (current ? 'chosen' : '')}
          aria-current={current ? 'page' : undefined}
          aria-description={chat.state === 'approval' ? t('chat:approval.required') : undefined}
          onClick={() => select(chat.id)}
        >
          <ListTitle title={chat.title} />
          {chat.state === 'approval' && <i />}
        </button>
      )}
      {!editing && (
        <Actions
          historyRow
          label={t('chat:thread.optionsFor', { title: chat.title })}
          items={options(chat, true)}
        />
      )}
    </div>
  );
}
