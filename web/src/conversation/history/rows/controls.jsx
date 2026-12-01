import React from 'react';
import { SquarePen, PanelLeftClose, ChevronRight } from 'lucide-react';
import { SearchField } from '../../../ui/controls/search/SearchField.jsx';
import { Icon } from '../../../ui/controls/icon/button';
import { NewFolderButton } from '../folders/controls/NewFolderButton';

export function HistoryControls({
  t,
  searching,
  open,
  collapse,
  query,
  filter,
  closeSearch,
  newFolder,
}) {
  return (
    <div className="sideTitle historyHeading">
      {!searching && (
        <>
          <span>{t('chat:history.title')}</span>
          <NewFolderButton onCreate={newFolder} />
          <Icon
            icon={SquarePen}
            label={t('chat:thread.new')}
            click={() => open('New')}
          />
          {collapse && (
            <Icon
              icon={PanelLeftClose}
              label={t('common:navigation.collapseSidebar')}
              click={collapse}
            />
          )}
        </>
      )}
      <SearchField
        expanded={searching}
        expand={() => open('Search')}
        label={t('chat:history.search')}
        value={query}
        onChange={filter}
        close={closeSearch}
      />
    </div>
  );
}
export function AccountButton({ account, open, t }) {
  return (
    <button className="sidefoot" onClick={() => open('Account')}>
      <span className="initial" aria-hidden="true">
        {account.name.slice(0, 2).toLocaleUpperCase()}
      </span>
      <span>
        {account.name}
        <small>{t('common:account.organization')}</small>
      </span>
      <ChevronRight className="accountChevron" aria-hidden="true" />
    </button>
  );
}
