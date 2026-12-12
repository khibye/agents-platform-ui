import { useId } from "react";
import { useLocale } from "../../../../i18n";
import { FolderRow } from "../controls/FolderRow";
import { FolderEditor } from "../forms/management/FolderEditor";
import { FolderNameForm } from "../forms/naming/FolderNameForm";
import { useFolders } from "../state/context";
import { ChatRows } from "./ChatRows";
import { FolderReveal } from "./FolderReveal";

function FolderBranch({ folder }) {
  const { tree } = useFolders();
  const id = useId();
  const expandable = tree.index.hasContents(folder.id) || (tree.editor?.kind === "create" && tree.editor.id === folder.id);
  const expanded = expandable && tree.expanded.has(folder.id);
  return (
    <div className="folderBranch">
      <FolderRow folder={folder} expanded={expanded} controls={id} />
      <FolderReveal id={id} expanded={expanded}>
        <BranchContents parentId={folder.id} />
      </FolderReveal>
    </div>
  );
}

export function BranchContents({ parentId = null, foldersOnly = false }) {
  const { history, session, tree } = useFolders();
  const { t } = useLocale();
  const children = tree.index.children(parentId);
  const chats = tree.index.conversations(parentId);
  const creating =
    tree.editor?.id === parentId && tree.editor.kind === "create";
  const branches = children.map((folder) => (
    <FolderBranch key={folder.id} folder={folder} />
  ));
  return (
    <>
      {parentId === null && (
        <span role="status" className="folderAnnouncement">
          {tree.saved && t("folders:acknowledgementSaved")}
        </span>
      )}
      {creating && (
        <FolderNameForm
          cancel={tree.close}
          save={(name) => session.createFolder(name, parentId)}
          onSaved={(name) => tree.confirmSaved({ name, parentId })}
        />
      )}
      {parentId === null && <FolderEditor />}
      {branches}
      {!foldersOnly && <ChatRows chats={chats} history={history} />}
      {parentId && !creating && !children.length && !chats.length && (
        <small className="folderEmpty">{t("folders:empty")}</small>
      )}
    </>
  );
}
