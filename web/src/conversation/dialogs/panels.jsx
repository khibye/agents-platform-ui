import React from 'react';
import { Trash2, X } from 'lucide-react';
import { Destination } from '../../workspace/home/ModeChooser.jsx';
import { Icon } from '../../ui/controls/icon/button';
import { AgentDirectory } from './views/agents';
import { DeleteConversation } from './views/management/delete';
import { MoveChat } from '../folders/picker/MoveChat';
import { Account } from './views/account';
import { Archive } from './views/management/archive';

const views = {
  Delete: DeleteConversation,
  MoveChat,
  Agents: AgentDirectory,
  Archived: Archive,
  Account,
  SignIn: Account,
};
function NewConversation({ open, nav }) {
  return <Destination single={() => open('Agents')} orchestrate={() => nav('Orchestration')} />;
}
export function Panel(props) {
  const { kind, t, close } = props;
  const labels = {
    Delete: t('chat:delete.title'),
    MoveChat: t('folders:moveChat'),
    Agents: t('common:agents.directory'),
    New: t('chat:thread.new'),
    Archived: t('chat:history.archivedTitle'),
    Account: t('common:account.organization'),
    SignIn: t('common:account.signIn'),
  };
  const Content = kind === 'New' ? NewConversation : views[kind];
  if (!Content) return null;
  const inline = ['Account', 'Archived', 'SignIn'].includes(kind);
  const Heading = inline ? 'h1' : 'h2';
  return (
    <section
      className="contextPanel"
      aria-label={labels[kind]}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && inline) close();
      }}
    >
      {kind === 'Delete' && (
        <span className="deleteSymbol">
          <Trash2 />
        </span>
      )}
      <div className="panelTitle">
        <Heading id="panel-heading" tabIndex={inline ? undefined : -1}>{labels[kind]}</Heading>
        <Icon icon={X} label={t('common:actions.close')} click={close} />
      </div>
      <Content {...props} />
    </section>
  );
}
