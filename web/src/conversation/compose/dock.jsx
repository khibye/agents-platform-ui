import React, { useEffect } from 'react';
import { useComposerSize } from '../../chat/composer/sizing/use-composer-size';
import { Queue } from './queue/list';
import { Desk } from './desk';
import { PausedInput } from './input/review/paused';
export function ComposerDock({
  chat,
  t,
  he,
  agent,
  writer,
  feed,
  onComposerFocus,
  modal,
  commands,
}) {
  const approval = chat.state === 'approval',
    draft = commands.draft;
  useEffect(() => {
    if (!approval && !modal) writer.current?.focus({ preventScroll: true });
  }, [approval]);
  useComposerSize(writer, feed, draft.text, [chat.id, approval, modal].join('/'));
  return (
    <div
      onFocusCapture={onComposerFocus}
      className="dock"
      role="region"
      aria-label={t('chat:composer.region')}
    >
      <Queue chat={chat} commands={commands} />
      {approval ? (
        <PausedInput agent={agent} text={draft.text} he={he} t={t} />
      ) : (
        <Desk
          writer={writer}
          text={draft.text}
          input={draft.input}
          he={he}
          t={t}
          agent={agent}
          chat={chat}
          editing={draft.editing}
          send={commands.send}
          control={commands.control}
          steer={() => commands.steer(null)}
          cancel={() => draft.cancel()}
        />
      )}
    </div>
  );
}
