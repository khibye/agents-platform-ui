import { useLocale } from '../../../../i18n';
import { FolderRow } from '../controls/FolderRow';
import { FolderEditor } from '../forms/management/FolderEditor';
import { FolderNameForm } from '../forms/naming/FolderNameForm';
import { useFolders } from '../state/context';
import { ChatRows } from './ChatRows';

function FolderBranch({ folder }) {
  const { tree } = useFolders();
  const expanded = tree.expanded.has(folder.id);
  return (
    <div className="folderBranch">
      <FolderRow folder={folder} expanded={expanded} />
      <FolderEditor key={folder.revision} folder={folder} />
      {expanded && (
        <div className="folderChildren">
          <BranchContents parentId={folder.id} />
        </div>
      )}
    </div>
  );
}

export function BranchContents({ parentId = null }) {
  const { history, session, tree } = useFolders();
  const { t } = useLocale();
  const children = tree.index.children(parentId);
  const chats = tree.index.conversations(parentId);
  const creating =
    tree.editor?.id === parentId && tree.editor.kind === 'create';
  return (
    <>
      {creating && (
        <FolderNameForm
          cancel={tree.close}
          save={(name) => session.createFolder(name, parentId)}
        />
      )}
      {children.map((folder) => (
        <FolderBranch key={folder.id} folder={folder} />
      ))}
      <ChatRows chats={chats} history={history} />
      {parentId && !creating && !children.length && !chats.length && (
        <small className="folderEmpty">{t('folders:empty')}</small>
      )}
    </>
  );
}
