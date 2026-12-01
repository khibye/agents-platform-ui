import { pathFor } from '../../../../routing/destinations';
import { useWorkspace } from '../../../../state/context';
import { workspaceName } from '../../../../../workspace/destinations';

export function usePageDestinations(close) {
  const {
    route,
    chats,
    session,
    appearance: { t },
  } = useWorkspace();
  const id = route.chatPage ? route.id : chats.chats.find((chat) => !chat.archived)?.id;
  return function destination(area) {
    const current = route.area === area;
    const needsAgent = area === 'Single agent' && !id && !session.folders?.length && !current;
    return {
      label: workspaceName(area, t),
      current,
      path: needsAgent ? undefined : pathFor(area, id),
      visit() {
        close();
        if (needsAgent) route.open('Agents');
        else route.nav(area, id, current);
      },
    };
  };
}
