import { Layers3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '../../../../i18n';
import { useWorkspace } from '../../../state/context';
import { PageLocation } from './PageLocation';
import { WorkspaceControls } from './WorkspaceControls';

import { RailLauncher } from '../rail/disclosure/RailLauncher';
import { HistoryToggle } from './history/HistoryToggle';

function Wordmark() {
  const { t } = useLocale();
  const { route } = useWorkspace();
  return (
    <Link className="wordmark" dir="ltr" to="/workspace" onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      route.nav('Workspace');
    }}>
      <Layers3 aria-hidden="true" />
      {t('common:brand.name')}
    </Link>
  );
}

export function Toolbar({ disclosure }) {
  const { dir } = useLocale();
  return (
    <header className="globalbar">
      <div className="toolbarNavigation" dir={dir}>
        <RailLauncher disclosure={disclosure} />
        <HistoryToggle />
        <Wordmark />
        <PageLocation />
      </div>
      <WorkspaceControls />
    </header>
  );
}
