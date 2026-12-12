import React, { useId } from 'react';
import { LockKeyhole } from 'lucide-react';
import { Actions } from '../../ui/controls/menu/Actions.jsx';
import { Delivery } from './controls/delivery';
import { MessageInput } from './input/editor';
import { DraftHint } from './controls/hint';
import { useNavigationFocus } from './input/focus/use-navigation-focus';
function MessageTools({ t }) {
  const items = [
    { id: 'attach', label: t('chat:composer.attach'), disabled: true },
    { id: 'voice', label: t('chat:composer.voice'), disabled: true },
  ];
  return (
    <div className="composeTools">
      <Actions composer label={t('chat:composer.tools')} items={items} />
    </div>
  );
}
export function Desk(props) {
  const focus = useNavigationFocus();
  const hint = useId();
  const { agent, he, chat, send, t, paused } = props;
  const name = agent.names?.[he ? 'he' : 'en'] || agent.name,
    busy = chat.state === 'running';
  return (
    <form className="writingDesk" data-edit-paused={paused || undefined} onSubmit={send} {...focus}>
      <MessageTools t={t} />
      <MessageInput {...props} name={name} busy={busy} pauseHint={paused ? hint : undefined} />
      <DraftHint {...props} name={name} busy={busy} />
      <Delivery {...props} />
      {paused && (
        <small className="messagePauseReason" id={hint}>
          <LockKeyhole aria-hidden="true" size={13} />
          {t('chat:messageEdit.composerPaused')}
        </small>
      )}
    </form>
  );
}
