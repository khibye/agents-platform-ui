import React from 'react';
export function Archive({ chats, t, restore }) {
  const archived = chats.filter((chat) => chat.archived);
  if (!archived.length) return <p>{t('chat:history.noArchived')}</p>;
  return archived.map((chat) => (
    <button
      key={chat.id}
      className="option"
      aria-label={t('chat:history.restore', { title: chat.title })}
      onClick={() => restore(chat)}
    >
      <span>
        <bdi>{chat.title}</bdi> <span aria-hidden="true">↩</span>
      </span>
    </button>
  ));
}
