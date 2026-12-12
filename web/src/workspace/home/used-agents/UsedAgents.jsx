import { useId, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useWorkspace } from '../../../shell/state/context';
import { useLocale } from '../../../i18n';
import { AgentIcon } from '../../../ui/icons/AgentIcon';
import { AgentAvatar } from '../../../ui/icons/agent-avatar/AgentAvatar';
import { SearchField } from '../../../ui/controls/search/SearchField';
import { TitleSearch } from '../../../ui/titles/search/title-search';
import './used-agents.css';

// The workspace sorts chats by most recent activity.
function activityByAgent(chats) {
  const activity = new Map();
  for (const chat of chats) {
    if (!chat.agentId) continue;
    const group = activity.get(chat.agentId) ?? { latest: chat, count: 0 };
    activity.set(chat.agentId, {
      ...group,
      active: group.active ?? (chat.archived ? undefined : chat),
      count: group.count + 1,
    });
  }
  return activity;
}

export function UsedAgents() {
  const { chats, session, route, agentFilter } = useWorkspace();
  const { t, locale } = useLocale();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const heading = useId();
  const activities = activityByAgent(chats.chats);
  if (!activities.size) return null;

  const catalog = new Map(session.agents.map(agent => [agent.id, agent]));
  const search = new TitleSearch(query, locale);
  const results = [...activities].flatMap(([id, activity]) => {
    const agent = catalog.get(id);
    const localized = agent?.names?.[locale];
    const label = typeof localized === 'string' && localized ? localized : agent?.name || id;
    const names = [label, agent?.name, ...Object.values(agent?.names ?? {})];
    return names.some(name => typeof name === 'string' && search.matches(name))
      ? [{ id, activity, agent, label }]
      : [];
  });

  function open(id, { active, latest }) {
    agentFilter.only(id);
    if (active) route.selectHistoryChat(active.id);
    else route.nav('Single agent', null, false, {
      historyTarget: { kind: 'archived', id: latest.id },
    });
  }

  function closeSearch() {
    setSearching(false);
    setQuery('');
  }

  return (
    <section className="usedAgents" aria-labelledby={heading}>
      <div className="resumeHeading usedAgentsHeading">
        <h2 id={heading}>{t('workspace:usedAgents.title')}</h2>
        <div className="usedAgentsSearch">
          <SearchField
            expanded={searching}
            expand={() => setSearching(true)}
            close={closeSearch}
            label={t('workspace:usedAgents.search')}
            closeLabel={t('workspace:usedAgents.closeSearch')}
            placeholder={t('workspace:home.search')}
            value={query}
            onChange={setQuery}
            insideSelector=".usedAgentTrack"
          />
        </div>
      </div>
      {results.length ? (
        <ul className="usedAgentTrack" role="list">
          {results.map(({ id, activity, agent, label }) => (
            <li key={id}>
              <button className="usedAgentCard" type="button" onClick={() => open(id, activity)}>
                <span className="usedAgentSymbol" aria-hidden="true">
                  <AgentAvatar image={agent?.image} fallback={<AgentIcon name={agent?.icon ?? ''} />} />
                </span>
                <ChevronRight className="usedAgentArrow" aria-hidden="true" />
                <span className="usedAgentLabel">
                  <bdi>{label}</bdi>
                  <small>{t('workspace:usedAgents.chats', { count: activity.count })}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p role="status">{t('workspace:usedAgents.empty')}</p>}
    </section>
  );
}
