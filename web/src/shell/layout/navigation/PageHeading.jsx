import { ChevronRight, PanelLeftOpen } from 'lucide-react';
import { workspaceName } from '../../../workspace/destinations';
import { Icon } from '../../../ui/controls/icon/button';
import { useWorkspace } from '../../state/context';

export function PageHeading() {
  const {
    route,
    appearance: { t },
  } = useWorkspace();
  if (route.area === 'Workspace') return null;
  if (route.chatPage)
    return (
      <section className="pageHeading" aria-label={t('common:navigation.singleAgent')}>
        {!route.side && (
          <Icon
            icon={PanelLeftOpen}
            label={t('common:navigation.openSidebar')}
            click={() => route.sidebar(true)}
          />
        )}
        <strong>{t('common:navigation.singleAgent')}</strong>
      </section>
    );
  return (
    <section className="pageHeading" aria-label={workspaceName(route.area, t)}>
      <button onClick={() => route.nav('Workspace')}>
        {t('common:navigation.workspace')}
        <ChevronRight />
        {workspaceName(route.area, t)}
      </button>
    </section>
  );
}
