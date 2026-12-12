import { useState } from 'react';
import { ScrollRegion } from '../../../../ui/controls/scroll/ScrollRegion';
import { FolderDestination } from '../Destination';
import { destinationView } from './destinations';
import { DestinationBranches } from './DestinationBranches';

export function DestinationBrowser({ folders, current, selected, select, busy, locale, t, topLevel }) {
  const [query, search] = useState('');
  const [branches, setBranches] = useState({ query: '', expanded: null });
  const view = destinationView(folders, locale, query, current);
  const expanded = branches.query === query && branches.expanded ? branches.expanded : view.expanded;
  const root = topLevel ? t('folders:topLevel') : undefined;
  const path = selected === null ? root : view.paths.get(selected);
  function toggle(id) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setBranches({ query, expanded: next });
  }
  function choose(id) {
    select(id);
    setBranches({ query, expanded: new Set([...expanded, id]) });
  }
  return (
    <>
      <label className="folderPathSearch">
        <span>{t('folders:destinationSearch')}</span>
        <input
          value={query}
          onChange={(event) => search(event.target.value)}
          disabled={busy}
          placeholder={t('folders:destinationPathHelp')}
          dir="auto"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
          }}
        />
      </label>
      <ScrollRegion
        viewportClassName="folderDestinations"
        viewportProps={{ role: 'region', 'aria-label': t('folders:destination') }}
      >
        {topLevel && (
          <FolderDestination
            id={null}
            label={root}
            path={root}
            busy={busy}
            current={current === null}
            selected={selected === null}
            choose={select}
            t={t}
          />
        )}
        <DestinationBranches {...{ view, expanded, toggle, current, selected, busy, choose, t }} />
      </ScrollRegion>
      {!view.index.children(null).length && (!topLevel || query.trim()) && (
        <p className="folderMoveHelp">
          {t(query.trim() ? 'folders:noMatchingDestinations' : 'folders:noDestinations')}
        </p>
      )}
      <div className="folderMovePath" role="status">
        {path && (
          <>
            <span>{t('folders:destination')}</span>
            <bdi>{path}</bdi>
          </>
        )}
      </div>
    </>
  );
}
