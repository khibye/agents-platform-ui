import { Archive } from 'lucide-react';
import { useLocale } from '../../i18n';
import { useWorkspace } from '../../shell/state/context';
import { TitleSearch } from '../../ui/titles/search/title-search';
import { AccountButton, HistoryControls } from './rows/controls';
import { useFolderTree } from './folders/state/use-folder-tree';
import { FolderProvider } from './folders/state/context';
import { BranchContents } from './folders/view/BranchContents';
import { ChatRows } from './folders/view/ChatRows';
import './folders/styles/tree.css';
import './folders/styles/forms.css';

export function Sidebar(history) {
  const { t, chats, selected, open, searching, query } = history;
  const { locale } = useLocale();
  const { session } = useWorkspace();
  const tree = useFolderTree(session.folders, chats, selected, locale);
  const search = new TitleSearch(searching ? query : '', locale);
  const matches = search.active
    ? chats.filter((chat) => !chat.archived && search.matches(chat.title))
    : [];
  return (
    <aside
      ref={tree.sidebar}
      className="sidebar"
      aria-label={t('chat:history.title')}
    >
      <HistoryControls {...history} newFolder={() => tree.create(null)} />
      <div className="history">
        {search.active ? (
          matches.length ? (
            <ChatRows chats={matches} history={history} />
          ) : (
            <small>{t('chat:history.noMatches')}</small>
          )
        ) : (
          <FolderProvider value={{ tree, session, history }}>
            <BranchContents />
          </FolderProvider>
        )}
      </div>
      <button className="archiveLink" onClick={() => open('Archived')}>
        <Archive />
        {t('chat:history.archived')}
      </button>
      <AccountButton {...history} />
    </aside>
  );
}
