import { ChartNoAxesColumn, Database, Mail, Workflow } from 'lucide-react';
import { useLocale } from '../../../i18n';
import './orchestration.css';

export function Orchestration() {
  const { t } = useLocale();
  return (
    <main className="orchestrationPage">
      <div className="orchestrationCopy">
        <p className="orchestrationStatus">{t('workspace:orchestration.soon')}</p>
        <h1>{t('workspace:orchestration.title')}</h1>
        <p className="orchestrationSummary">{t('workspace:orchestration.summary')}</p>
      </div>
      <div className="orchestrationMap" aria-hidden="true">
        <span className="orchestrationHub"><Workflow /></span>
        <div className="orchestrationAgents">
          <span><ChartNoAxesColumn /></span>
          <span><Database /></span>
          <span><Mail /></span>
        </div>
      </div>
    </main>
  );
}
