import { ArchivedRows } from "./archived/ArchivedRows";
import { useLocale } from "../../i18n";
import { useWorkspace } from "../../shell/state/context";
import { HistoryControls } from "./rows/controls";
import { useFolderTree } from "./folders/state/use-folder-tree";
import { FolderProvider } from "./folders/state/context";
import { BranchContents } from "./folders/view/BranchContents";
import { useFolderDrag } from "./folders/drag/use-folder-drag";
import { ChatRows } from "./folders/view/ChatRows";
import { HistorySections } from "./sections/HistorySections";
import { DragFeedback } from "./folders/drag/view/Feedback";
import "./folders/styles/tree.css";
import "./folders/styles/forms.css";

function sectionFor(target, chats, folders) {
  if (target?.kind === "folder") return 0;
  const chat = chats.find((row) => row.id === target?.id);
  if (!chat) return null;
  if (chat.archived) return 2;
  return folders.some((folder) => folder.id === chat.folderId) ? 0 : 1;
}

export function Sidebar(history) {
  const { t, chats, selected, searching, query, empty, historyTarget } = history;
  const { locale } = useLocale();
  const { session, agentFilter } = useWorkspace();
  const filtering = agentFilter.chosen.length > 0;
  const visibleChats = agentFilter.matches;
  const tree = useFolderTree(
    session.folders,
    visibleChats,
    selected,
    locale,
    searching ? query : "",
    historyTarget,
  );
  const drag = useFolderDrag(tree, session, chats);
  const targetSection = sectionFor(historyTarget, visibleChats, session.folders);
  const noMatches =
    tree.searchActive &&
    !tree.index.children(null).length &&
    !tree.index.conversations(null).length;
  return (
    <aside
      ref={tree.sidebar}
      className="sidebar"
      aria-label={t("chat:history.title")}
    >
      <HistoryControls {...history} agentFilter={agentFilter} newFolder={() => tree.create(null)} />
      <FolderProvider value={{ tree, session, history, drag }}>
        <div className="history" data-searching={tree.searchActive || undefined} ref={drag.scroll}>
          <DragFeedback drag={drag} />
          <HistorySections
            subject={history.account.subject}
            editor={tree.editor}
            historyTarget={historyTarget}
            targetSection={targetSection}
            searching={tree.searchActive}
            drag={drag}
            t={t}
            sections={[
              {
                key: "folders",
                label: t("folders:section"),
                content: <BranchContents foldersOnly />,
              },
              {
                key: "conversations",
                label: t("chat:history.conversations"),
                content: (
                  <>
                    {noMatches && <small>{t("chat:history.noMatches")}</small>}
                    <ChatRows
                      chats={tree.index.conversations(null)}
                      history={history}
                    />
                    {!tree.searchActive && filtering && !visibleChats.some(chat => !chat.archived) && (
                      <small>{t("chat:history.noMatches")}</small>
                    )}
                    {empty && !tree.searchActive && !filtering && (
                      <small>{t("workspace:home.empty")}</small>
                    )}
                  </>
                ),
              },
              {
                key: "archived",
                label: t("chat:history.archived"),
                content: <ArchivedRows query={searching ? query : ""} visibleChats={visibleChats} filtering={filtering} />,
              },
            ]}
          />
        </div>
      </FolderProvider>
      {history.resizeHandle}
    </aside>
  );
}
