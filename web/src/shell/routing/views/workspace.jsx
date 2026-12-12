import { Workspace } from '../../../workspace/routes/WorkspacePage';
import { useWorkspace } from '../../state/context';

export function WorkspacePage() {
  const {
    route,
    appearance,
    session,
  } = useWorkspace();
  const props = {
    ...appearance,
    area: route.area,
    agents: session.agents,
    open: route.open,
    visit: route.nav,
    select: route.selectRecentChat,
    selectSearchChat: route.selectHistoryChat,
    searching: route.searching && !route.historyAtWorkspace,
    query: route.query,
    filter: route.filter,
    closeSearch: route.closeSearch,
  };
  return <Workspace {...props} />;
}
