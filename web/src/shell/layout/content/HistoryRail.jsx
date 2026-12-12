import "./history-rail.css";
import { useHistoryWidth } from "./history/use-width";
import { WidthDivider } from "./history/WidthDivider";
import { HistoryToggle } from "./history/toggle/HistoryToggle";
import { Sidebar } from "../../../conversation/history/sidebar";
import { useWorkspace } from "../../state/context";

function HistoryPanel({ resizeHandle }) {
  const {
    route,
    appearance: { t },
    chats,
    account,
  } = useWorkspace();
  return (
    <Sidebar
      t={t}
      resizeHandle={resizeHandle}
      chats={chats.chats}
      selected={route.id}
      select={route.select}
      selectSearchChat={route.selectHistoryChat}
      selectSearchFolder={route.selectSearchFolder}
      historyTarget={route.historyTarget}
      account={account}
      open={route.open}
      searching={route.searching}
      query={route.query}
      filter={route.filter}
      closeSearch={route.closeSearch}
      rename={chats.rename}
      options={chats.options}
      rowEdit={route.rowEdit}
      editRow={route.editRow}
    />
  );
}

export function HistoryRail() {
  const {
    route,
    account,
    appearance: { t },
  } = useWorkspace();
  const sizing = useHistoryWidth(account.subject);
  if (!route.chatPage && !route.historyAtWorkspace) return null;
  return (
    <>
      <div className="historyToggleAnchor"><HistoryToggle /></div>
      <div
        id="workspace-history"
        className="historyRail"
        data-open={route.side}
        aria-hidden={!route.side}
        inert={!route.side ? true : undefined}
        style={{ "--history-width": `${sizing.width}px` }}
      >
        <HistoryPanel
          resizeHandle={
            <WidthDivider
              sizing={sizing}
              label={t("common:navigation.resizeHistory")}
            />
          }
        />
      </div>
    </>
  );
}
