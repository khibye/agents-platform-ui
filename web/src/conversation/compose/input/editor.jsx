import React from 'react';
import { WritingScroll } from '../../../chat/composer/overflow/WritingScroll';
import { composerKeyboard } from './keyboard';
export function MessageInput({ writer, text, input, he, t, name, editing, busy, cancel }) {
  const label = t('chat:composer.messageAgent', { name });
  let placeholder = t('chat:composer.messagePlaceholder', { name });
  if (busy) placeholder = t('chat:queue.followUpPlaceholder');
  if (editing) placeholder = t('chat:queue.editPlaceholder');
  const direction = text.trim() ? 'auto' : he ? 'rtl' : 'ltr';
  return (
    <WritingScroll writer={writer} text={text}>
      <textarea
        rows={3}
        dir={direction}
        ref={writer}
        onKeyDown={composerKeyboard({ input, cancel, editing })}
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(e) => input(e.target.value)}
      />
    </WritingScroll>
  );
}
