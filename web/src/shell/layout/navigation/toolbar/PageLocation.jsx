import { workspaceName } from '../../../../workspace/destinations';
import { useWorkspace } from '../../../state/context';

export function PageLocation() {
  const {
    route,
    appearance: { t },
  } = useWorkspace();
  if (route.area === 'Workspace') return null;
  const current = route.chatPage
    ? t('common:navigation.conversations')
    : workspaceName(route.area, t);
  return <span className="location" dir="auto">{current}</span>;
}
