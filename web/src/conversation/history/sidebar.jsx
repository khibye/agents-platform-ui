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

export function Sidebar(history) {
  const { t, chats, selected, searching, query, empty, historyTarget } = history;
  const { locale } = useLocale();
  const { session } = useWorkspace();
  const tree = useFolderTree(
    session.folders,
    chats,
    selected,
    locale,
    searching ? query : "",
    historyTarget,
  );
  const drag = useFolderDrag(tree, session, chats);
  const targetChat = historyTarget?.kind === "chat"
    ? chats.find((chat) => chat.id === historyTarget.id && !chat.archived)
    : null;
  const filedTarget = targetChat && session.folders.some(
    (folder) => folder.id === targetChat.folderId,
  );
  const targetSection = historyTarget?.kind === "folder" || filedTarget
    ? 0
    : targetChat && 1;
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
      <HistoryControls {...history} newFolder={() => tree.create(null)} />
      <FolderProvider value={{ tree, session, history, drag }}>
        <div className="history" ref={drag.scroll}>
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
                    {empty && !tree.searchActive && (
                      <small>{t("workspace:home.empty")}</small>
                    )}
                  </>
                ),
              },
              {
                key: "archived",
                label: t("chat:history.archived"),
                content: <ArchivedRows query={searching ? query : ""} />,
              },
            ]}
          />
        </div>
      </FolderProvider>
      {history.resizeHandle}
    </aside>
  );
}
