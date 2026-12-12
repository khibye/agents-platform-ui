import { FolderMatches } from './folders/FolderMatches';
import { useFolderMatches } from './folders/use-folder-matches';
import { useLocale } from '../../../i18n';
import { SearchField } from '../../../ui/controls/search/SearchField.jsx';
import { ReorderRows } from '../../../ui/motion/ReorderRows';
import { RecentRow } from './RecentRow';
import { TitleSearch } from '../../../ui/titles/search/title-search';

function SearchHeading({ open, searching, query, filter, closeSearch }) {
  const { t } = useLocale();
  return (
    <div className="resumeHeading">
      <h2>{t('workspace:home.recent')}</h2>
      <SearchField
        expanded={searching}
        expand={() => open('Search')}
        label={t('workspace:home.search')}
        value={query}
        onChange={filter}
        close={closeSearch}
      />
    </div>
  );
}

export function RecentConversations({ chats, select, selectSearchChat, ...search }) {
  const { t, locale } = useLocale();
  const titleSearch = new TitleSearch(search.searching ? search.query : '', locale);
  const folders = useFolderMatches(titleSearch);
  const matches = chats.filter((chat) => !chat.archived && titleSearch.matches(chat.title));
  const visible = titleSearch.active ? matches : matches.slice(0, 3);
  return (
    <section className="recentWork">
      <SearchHeading {...search} />
      <ReorderRows items={visible}>{(chat, rowRef) => (
        <RecentRow key={chat.id} rowRef={rowRef} chat={chat} select={titleSearch.active ? selectSearchChat : select} />
      )}</ReorderRows>
      <FolderMatches folders={folders} chats={chats} />
      {!visible.length && !folders.length && (
        <p>{t(titleSearch.active ? 'workspace:home.noMatch' : 'workspace:home.empty')}</p>
      )}
    </section>
  );
}
