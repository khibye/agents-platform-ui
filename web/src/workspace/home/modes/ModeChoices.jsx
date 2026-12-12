import { Blocks, Workflow } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { ModeCard } from './ModeCard';

export function ModeChoices({ open, visit }) {
  const { t } = useLocale();
  return (
    <div className="modeChoices">
      <ModeCard
        icon={Blocks}
        name={t('workspace:home.startChat')}
        description={t('workspace:home.singleDetail')}
        onSelect={() => open('Agents')}
      />
      <ModeCard
        icon={Workflow}
        name={t('workspace:destinations.Orchestration')}
        description={t('workspace:home.orchestrationDetail')}
        onSelect={() => visit('Orchestration')}
      />
    </div>
  );
}
