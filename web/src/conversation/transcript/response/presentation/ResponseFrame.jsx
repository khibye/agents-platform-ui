import { AgentIcon } from '../../../../ui/icons/AgentIcon';

export function ResponseFrame({ agent, awaitingAnswer, children }) {
  return (
    <div className="assistantResponse" data-awaiting-answer={awaitingAnswer || undefined}>
      <div className="agent">
        <span><AgentIcon name={agent.icon} /></span>
        {agent.name}
      </div>
      {children}
    </div>
  );
}
