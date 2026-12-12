import { useLocale } from '../../i18n';
import { ModeChoices } from './modes/ModeChoices';
import { RecentConversations } from './recent/RecentConversations';
import { WorkspaceManagement } from './tools/WorkspaceManagement';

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
      <RecentConversations open={open} chats={chats} select={select} {...search} />
      <WorkspaceManagement visit={visit} />
    </HomeSurface>
  );
}
