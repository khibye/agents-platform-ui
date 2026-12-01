import { useLocale } from '../../i18n';
import { ModeChoices } from './modes/ModeChoices';
import { RecentConversations } from './recent/RecentConversations';
import { WorkspaceTools, WorkspaceManagement } from './tools/WorkspaceTools';

function HomeSurface({ children }) {
  const { t } = useLocale();
  return (
    <main className="workspaceOverview">
      <h1>{t('workspace:destinations.Workspace')}</h1>
      {children}
    </main>
  );
}

export function HomePage({ visit, open, chats, select, ...search }) {
  return (
    <HomeSurface>
      <ModeChoices visit={visit} open={open} />
      <WorkspaceTools visit={visit} chats={chats} />
      <RecentConversations open={open} chats={chats} select={select} {...search} />
      <WorkspaceManagement visit={visit} />
    </HomeSurface>
  );
}
