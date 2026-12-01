import { PlatformScreen, areas } from '../../../workspace/routes/PlatformPage';
import { Workspace } from '../../../workspace/routes/WorkspacePage';
import { useWorkspace } from '../../state/context';

export function WorkspacePage() {
  const {
    route,
    appearance,
    account,
    session,
    chats: { chats },
  } = useWorkspace();
  const props = {
    ...appearance,
    area: route.area,
    agents: session.agents,
    principal: account,
    open: route.open,
    visit: route.nav,
    chats,
    select: route.select,
    searching: route.searching,
    query: route.query,
    filter: route.filter,
    closeSearch: route.closeSearch,
  };
  if (areas.some(([key]) => key === route.area)) return <PlatformScreen {...props} />;
  return <Workspace {...props} />;
}
