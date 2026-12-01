import { Layers3 } from 'lucide-react';
import { useLocale } from '../../../../i18n';
import { PageLocation } from './PageLocation';
import { WorkspaceControls } from './WorkspaceControls';

import { RailLauncher } from '../rail/disclosure/RailLauncher';

function Wordmark() {
  const { t } = useLocale();
  return (
    <div className="wordmark">
      <Layers3 />
      {t('common:brand.name')}
    </div>
  );
}

export function Toolbar({ disclosure }) {
  return (
    <header className="globalbar">
      <RailLauncher disclosure={disclosure} />
      <Wordmark />
      <PageLocation />
      <WorkspaceControls />
    </header>
  );
}
