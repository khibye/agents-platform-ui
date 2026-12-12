import { Check } from 'lucide-react';
import { AgentAvatar } from '../../../ui/icons/agent-avatar/AgentAvatar';
import { useLocale } from '../../../i18n';
import { useWorkspace } from '../../../shell/state/context';
import { AgentManagement } from './agents/AgentManagement';
import './presentation/connections.css';

export function Connections({ agents }) {
  const { t, locale } = useLocale();
  const { account, previewAgents } = useWorkspace();
  const managed = new Set(previewAgents.rows.map(row => row.id));
  return (
    <main className="connectionsPage">
      <AgentManagement account={account} preview={previewAgents}>
        {agents.filter(agent => (agent.available || agent.connection) && !managed.has(agent.id)).map(agent => (
          <li className="connectionRow" key={agent.id}>
            <span className="glyph"><AgentAvatar image={agent.image} /></span>
            <div className="connectionIdentity"><strong><bdi>{agent.names?.[locale] || agent.name}</bdi></strong></div>
            <span className="connectionStatus"><Check aria-hidden="true" />{t('workspace:connections.connected')}</span>
          </li>
        ))}
      </AgentManagement>
    </main>
  );
}
