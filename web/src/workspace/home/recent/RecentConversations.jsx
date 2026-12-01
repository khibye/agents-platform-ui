import { useLocale } from '../../../i18n';
import { SearchField } from '../../../ui/controls/search/SearchField.jsx';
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

export function RecentConversations({ chats, select, ...search }) {
  const { t, locale } = useLocale();
  const titleSearch = new TitleSearch(search.searching ? search.query : '', locale);
  const matches = chats.filter((chat) => !chat.archived && titleSearch.matches(chat.title));
  const visible = titleSearch.active ? matches : matches.slice(0, 3);
  return (
    <section className="recentWork">
      <SearchHeading {...search} />
      {visible.map((chat) => (
        <RecentRow key={chat.id} chat={chat} select={select} />
      ))}
      {!visible.length && (
        <p>{t(titleSearch.active ? 'workspace:home.noMatch' : 'workspace:home.empty')}</p>
      )}
    </section>
  );
}
