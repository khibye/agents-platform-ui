import React from 'react';
import { AgentIcon } from '../../ui/icons/AgentIcon';
import { Actions } from '../../ui/controls/menu/Actions.jsx';
import { EditableTitle } from '../../ui/titles/heading/EditableTitle.jsx';
export function ConversationHeading({ chat, agent, t, options, modal, close, rename }) {
  const title = chat.id === 'draft' && !chat.title ? t('chat:thread.new') : chat.title;
  return (
    <div className="pinnedChatTitle" role="region" aria-label={t('chat:thread.details')}>
      <div className="agentpick">
        <span className="agentIdentity">
          <AgentIcon name={agent.icon} />
          {agent.name}
        </span>
        <Actions label={t('chat:thread.options')} items={options(chat)} />
      </div>
      <EditableTitle
        title={title}
        label={t('chat:actions.rename')}
        editing={modal === 'Rename'}
        onCancel={close}
        onSave={rename}
      />
    </div>
  );
}
