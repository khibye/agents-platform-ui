import { Link } from 'react-router-dom';
import aceBlack from '../../../../assets/brand/variants/suits-only/full-cut/ace-black.png';
import aceWhite from '../../../../assets/brand/variants/suits-only/full-cut/ace-white.png';
import { useLocale } from '../../../../i18n';
import { useWorkspace } from '../../../state/context';
import { PageLocation } from './PageLocation';
import { WorkspaceControls } from './WorkspaceControls';

import { RailLauncher } from '../rail/disclosure/RailLauncher';

function Wordmark() {
  const { t } = useLocale();
  const { route, appearance: { dark } } = useWorkspace();
  return (
    <Link className="wordmark" aria-label={t('common:brand.name')} to="/workspace" onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      route.nav('Workspace');
    }}>
      <img className="wordmarkLogo" src={dark ? aceWhite : aceBlack} width="66" height="66" alt="" />
    </Link>
  );
}

export function Toolbar({ disclosure }) {
  const { dir } = useLocale();
  return (
    <header className="globalbar">
      <Wordmark />
      <div className="toolbarNavigation" dir={dir}>
        <RailLauncher disclosure={disclosure} />
        <PageLocation />
      </div>
      <WorkspaceControls />
    </header>
  );
}
