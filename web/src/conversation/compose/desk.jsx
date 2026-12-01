import React from 'react';
import { Actions } from '../../ui/controls/menu/Actions.jsx';
import { Delivery } from './controls/delivery';
import { MessageInput } from './input/editor';
import { DraftHint } from './controls/hint';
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
  const { agent, he, chat, send, t } = props;
  const name = agent.names?.[he ? 'he' : 'en'] || agent.name,
    busy = chat.state === 'running';
  return (
    <form className="writingDesk" onSubmit={send}>
      <MessageTools t={t} />
      <MessageInput {...props} name={name} busy={busy} />
      <DraftHint {...props} name={name} busy={busy} />
      <Delivery {...props} />
    </form>
  );
}
