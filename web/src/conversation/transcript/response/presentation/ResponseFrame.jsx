import { useLocale } from '../../../../i18n';
import '../styles/identity.css';
import { AgentIcon } from '../../../../ui/icons/AgentIcon';

export function ResponseFrame({ agent, awaitingAnswer, stopped, anchor, children }) {
  const { t } = useLocale();
  return (
    <div className="assistantResponse" data-message-anchor={anchor} data-awaiting-answer={awaitingAnswer || undefined}>
      <div className="agent">
        <span><AgentIcon name={agent.icon} /></span>
        {agent.name}
      </div>
      {stopped && <small className="responseStopped" role="status">{t('chat:run.stoppedShort')}</small>}
      {children}
    </div>
  );
}
