import { ChevronRight, FolderClosed, FolderOpen } from 'lucide-react';
import { useFolders } from '../state/context';
import { FolderActions } from './FolderActions';
import { FolderNameForm } from '../forms/naming/FolderNameForm';

export function FolderRow({ folder, expanded }) {
  const { tree, session } = useFolders();
  if (tree.editor?.kind === 'rename' && tree.editor.id === folder.id) {
    return (
      <FolderNameForm
        key={folder.revision}
        initial={folder.name}
        cancel={tree.close}
        save={(name) => session.renameFolder(folder, name)}
      />
    );
  }
  const Mark = expanded ? FolderOpen : FolderClosed;
  return (
    <div className="folderRow">
      <button
        className="folderToggle"
        data-folder-id={folder.id}
        type="button"
        aria-expanded={expanded}
        onClick={() => tree.toggle(folder.id)}
      >
        <ChevronRight className="folderChevron" aria-hidden="true" />
        <Mark aria-hidden="true" />
        <bdi>{folder.name}</bdi>
      </button>
      <FolderActions folder={folder} />
    </div>
  );
}
