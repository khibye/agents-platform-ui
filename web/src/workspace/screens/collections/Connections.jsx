import { ChevronRight, LogIn, Plug } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function Connections({ agents, visit }) {
  const { t, locale } = useLocale();
  return (
    <>
      {agents
        .filter((agent) => agent.available)
        .map((agent) => (
          <div className="hubrow" key={agent.id}>
            <Plug />
            {t('workspace:status.connected', { name: agent.names?.[locale] || agent.name })}
          </div>
        ))}
      <button className="hubrow" onClick={() => visit('Preferences')}>
        <LogIn />
        {t('workspace:status.signIn')}
        <ChevronRight />
      </button>
    </>
  );
}
