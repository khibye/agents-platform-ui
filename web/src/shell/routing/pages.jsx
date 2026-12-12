import { Navigate, useRoutes } from 'react-router-dom';
import { destinations } from './destinations';
import { LoadingStatus } from '../layout/feedback/status';
import { useWorkspace } from '../state/context';
import { ExistingConversation } from './views/chat';
import { WorkspacePage } from './views/workspace';

function pageFor(path, area) {
  if (path === '/conversations') return <Navigate to='/workspace?history=1' replace />;
  if (path === '/preferences' || path === '/notifications') {
    return <Navigate to='/workspace' state={{ openPreferences: true }} replace />;
  }
  if (area === 'Single agent') return <ExistingConversation />;
  return <WorkspacePage />;
}

const pages = destinations.map(({ path, area }) => ({ path, element: pageFor(path, area) }));
export function PageContent() {
  const { session } = useWorkspace(),
    page = useRoutes(pages);
  if (!session.ready) return <LoadingStatus />;
  return page;
}
