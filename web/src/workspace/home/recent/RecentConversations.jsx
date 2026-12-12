import { useLocale } from '../../../i18n';
import { SearchField } from '../../../ui/controls/search/SearchField.jsx';
import { ReorderRows } from '../../../ui/motion/ReorderRows';
import { RecentRow } from './RecentRow';
import { TitleSearch } from '../../../ui/titles/search/title-search';
import { WorkspaceSearchResults } from './search/WorkspaceSearchResults';
import { AgentFilter } from '../../../conversation/history/filter/AgentFilter';
import { useWorkspace } from '../../../shell/state/context';

function SearchHeading({ open, searching, query, filter, closeSearch, active, agentFilter }) {
  const { t } = useLocale();
  return (
    <div className="resumeHeading">
      <h2>{t(active ? 'workspace:home.searchResults' : 'workspace:home.recent')}</h2>
      <AgentFilter filter={agentFilter} />
      <SearchField
        expanded={searching}
        expand={() => open('Search')}
        label={t('workspace:home.search')}
        value={query}
        onChange={filter}
        close={closeSearch}
        insideSelector=".chatAgentFilterTrigger, [data-agent-filter-menu]"
      />
    </div>
  );
}

export function RecentConversations({ select, selectSearchChat, ...search }) {
  const { t, locale } = useLocale();
  const { agentFilter } = useWorkspace();
  const chats = agentFilter.matches;
  const titleSearch = new TitleSearch(search.searching ? search.query : '', locale);
  const recent = chats.filter((chat) => !chat.archived).slice(0, 3);
  return (
    <section className="recentWork">
      <SearchHeading {...search} active={titleSearch.active} agentFilter={agentFilter} />
      {titleSearch.active ? (
        <WorkspaceSearchResults search={titleSearch} query={search.query} chats={chats} selectChat={selectSearchChat} />
      ) : (
        <>
          <ReorderRows items={recent}>{(chat, rowRef) => (
            <RecentRow key={chat.id} rowRef={rowRef} chat={chat} select={select} />
          )}</ReorderRows>
          {!recent.length && <p>{t(agentFilter.chosen.length ? 'chat:history.noMatches' : 'workspace:home.empty')}</p>}
        </>
      )}
    </section>
  );
}
