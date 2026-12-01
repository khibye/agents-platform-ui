import { ChevronRight, LibraryBig, Workflow } from 'lucide-react';
import { useLocale } from '../../i18n';

function Choice({ icon: Icon, title, description, select }) {
  return (
    <button onClick={select}>
      <Icon />
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <ChevronRight />
    </button>
  );
}

export function Destination({ single, orchestrate }) {
  const { t } = useLocale();
  return (
    <div className="destinations">
      <Choice
        icon={LibraryBig}
        title={t('workspace:home.single')}
        description={t('workspace:home.chooserSingle')}
        select={single}
      />
      <Choice
        icon={Workflow}
        title={t('workspace:destinations.Orchestration')}
        description={t('workspace:home.chooserMany')}
        select={orchestrate}
      />
    </div>
  );
}
