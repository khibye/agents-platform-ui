import React from "react";
import { SquarePen } from "lucide-react";
import { SearchField } from "../../../ui/controls/search/SearchField.jsx";
import { Icon } from "../../../ui/controls/icon/button";
import { NewFolderButton } from "../folders/controls/NewFolderButton";
import { AgentFilter } from "../filter/AgentFilter";

export function HistoryControls({
  t,
  empty,
  searching,
  open,
  agentFilter,
  query,
  filter,
  closeSearch,
  newFolder,
}) {
  return (
    <div className="sideTitle historyHeading">
      {!searching && (
        <>
          <span>{t("chat:history.title")}</span>
          {!empty && (
            <Icon
              icon={SquarePen}
              label={t("chat:thread.new")}
              click={() => open("New")}
            />
          )}
          <NewFolderButton onCreate={newFolder} />
        </>
      )}
      <AgentFilter filter={agentFilter} />
      <SearchField
        expanded={searching}
        expand={() => open("Search")}
        label={t("chat:history.search")}
        value={query}
        onChange={filter}
        close={closeSearch}
        insideSelector=".historyRail, [data-history-menu], [data-agent-filter-menu], [role='dialog']"
      />
    </div>
  );
}
