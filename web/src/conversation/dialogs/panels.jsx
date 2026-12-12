import React, { useState } from 'react';
import { ChevronLeft, Trash2, X } from 'lucide-react';
import { Destination } from '../../workspace/home/ModeChooser.jsx';
import { Icon } from '../../ui/controls/icon/button';
import { AgentDirectory } from './views/agents';
import { DeleteConversation } from './views/management/delete';
import { MoveChat } from '../folders/picker/MoveChat';

const views = {
  Delete: DeleteConversation,
  MoveChat,
  Agents: AgentDirectory,
};
function NewConversation({ open, nav }) {
  return <Destination single={() => open('Agents')} orchestrate={() => nav('Orchestration')} />;
}
export function Panel(props) {
  const { kind, t, close, chooserBack, stage, busy } = props;
  const [pending, setPending] = useState(false);
  const labels = {
    Delete: t('chat:delete.title'),
    MoveChat: t('folders:moveChat'),
    Agents: t('common:agents.directory'),
    New: t('chat:thread.new'),
  };
  const Content = kind === 'New' ? NewConversation : views[kind];
  if (!Content) return null;
  return (
    <section className="contextPanel" data-chooser={kind === 'New' || kind === 'Agents' ? '' : undefined}
      aria-label={labels[kind]}>
      {kind === 'Delete' && (
        <span className="deleteSymbol">
          <Trash2 />
        </span>
      )}
      <div className="panelTitle">
        {chooserBack && (
          <span className="chooserBack">
            <Icon icon={ChevronLeft} label={t('common:actions.back')} click={chooserBack} />
          </span>
        )}
        <h2 id="panel-heading" tabIndex={-1}>{labels[kind]}</h2>
        <Icon icon={X} label={t('common:actions.close')} click={pending ? undefined : close} disabled={busy || pending} />
      </div>
      {stage ? (
        <div key={stage} className="chooserStage" data-direction={stage}>
          <Content {...props} onPending={setPending} />
        </div>
      ) : <Content {...props} onPending={setPending} />}
    </section>
  );
}
