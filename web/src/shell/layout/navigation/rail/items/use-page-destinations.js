import { pathFor } from '../../../../routing/destinations';
import { useWorkspace } from '../../../../state/context';
import { workspaceName } from '../../../../../workspace/destinations';

export function usePageDestinations(close) {
  const {
    route,
    chats,
    appearance: { t },
  } = useWorkspace();
  const id = route.chatPage ? route.id : chats.chats.find((chat) => !chat.archived)?.id;
  return function destination(area) {
    const current = area === 'Single agent' ? route.chatPage || route.historyAtWorkspace : route.area === area && !route.historyAtWorkspace;
    return {
      label: workspaceName(area, t),
      current,
      path: pathFor(area, id),
      visit() {
        close();
        if (area === 'Single agent' && !id) route.openHistory();
        else { route.nav(area, id, current); if (area === 'Single agent') route.sidebar(true); }
      },
    };
  };
}
