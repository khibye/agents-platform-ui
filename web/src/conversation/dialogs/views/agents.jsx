import { useEffect, useState } from 'react';
import { AgentAvatar } from '../../../ui/icons/agent-avatar/AgentAvatar';
import { AgentIcon } from '../../../ui/icons/AgentIcon';
import { ConnectMcp } from './connection/ConnectMcp';

export function AgentDirectory({ agents, previewConnections, refreshConnections, he, t, start, onPending }) {
  const [selected, setSelected] = useState(null);
  useEffect(() => { refreshConnections().catch(() => {}); }, [refreshConnections]);
  if (selected) return <ConnectMcp key={selected.id} connection={selected.connection} t={t}
    onReady={() => start(selected)} onCancel={() => setSelected(null)} onPending={onPending} />;

  const availableAgents = agents.map((agent) => {
    const locale = he ? 'he' : 'en';
    const canChat = agent.available && agent.capabilities.includes('chat');
    const description = agent.descriptions?.[locale] || agent.description;
    return (
      <button key={agent.id} className="option" disabled={!canChat}
        onClick={() => agent.connection ? setSelected(agent) : start(agent)}>
        <AgentAvatar image={agent.image} fallback={<AgentIcon name={agent.icon} />} />
        <span>
          <bdi>{agent.names?.[locale] || agent.name}</bdi>
          <small>
            {description}
            {!canChat && ' · ' + t('common:agents.unavailable')}
          </small>
        </span>
      </button>
    );
  });
  return (
    <>
      {availableAgents}
      {previewConnections.filter(item => !agents.some(agent => agent.id === item.id)).map(({ id, name, image }) => (
        <div key={id} className="directoryPreview">
          <AgentAvatar image={image} />
          <span>
            <bdi>{name}</bdi>
            <small>{t('common:agents.previewAgent')}</small>
          </span>
        </div>
      ))}
    </>
  );
}
