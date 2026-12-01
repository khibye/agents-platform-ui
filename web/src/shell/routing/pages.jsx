import { useRoutes } from 'react-router-dom';
import { destinations } from './destinations';
import { DialogPanel } from '../layout/dialog';
import { LoadingStatus } from '../layout/feedback/status';
import { useWorkspace } from '../state/context';
import { ExistingConversation } from './views/chat';
import { ConversationLibrary } from './views/library/ConversationLibrary';
import { WorkspacePage } from './views/workspace';

function pageFor(path, area) {
  if (path === '/conversations') return <ConversationLibrary />;
  if (area === 'Single agent') return <ExistingConversation />;
  return <WorkspacePage />;
}

const pages = destinations.map(({ path, area }) => ({ path, element: pageFor(path, area) }));
export function PageContent() {
  const { session, route } = useWorkspace(),
    page = useRoutes(pages);
  if (!session.ready) return <LoadingStatus />;
  if (['Account', 'Archived', 'SignIn'].includes(route.modal))
    return (
      <main className="panelPage">
        <DialogPanel />
      </main>
    );
  return page;
}
