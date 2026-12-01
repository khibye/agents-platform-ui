import { AgentIcon } from '../../../ui/icons/AgentIcon';
export function AgentDirectory({ agents, he, t, start }) {
  return agents.map((agent) => {
    const locale = he ? 'he' : 'en';
    const canChat = agent.available && agent.capabilities.includes('chat');
    const description = agent.descriptions?.[locale] || agent.description;
    return (
      <button key={agent.id} className="option" disabled={!canChat} onClick={() => start(agent)}>
        <AgentIcon name={agent.icon} />
        <span>
          {agent.names?.[locale] || agent.name}
          <small>
            {description}
            {!canChat && ' · ' + t('common:agents.unavailable')}
          </small>
        </span>
      </button>
    );
  });
}
