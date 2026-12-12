import { ListTitle } from '../../../../ui/titles/list/ListTitle';
import { Check, ChevronRight, FolderClosed, FolderOpen } from 'lucide-react';
import { useFolders } from '../state/context';
import { FolderActions } from './FolderActions';
import { FolderNameForm } from '../forms/naming/FolderNameForm';

export function FolderRow({ folder, expanded, controls }) {
  const { tree, session, drag, history } = useFolders();
  if (tree.editor?.kind === 'rename' && tree.editor.id === folder.id) {
    return (
      <FolderNameForm
        key={folder.revision}
        initial={folder.name}
        cancel={tree.close}
        save={(name) => session.renameFolder(folder, name)}
        onSaved={(name) => tree.confirmSaved({ id: folder.id, name })}
      />
    );
  }
  function beginDrag(event) {
    if (event.target.closest('button:not(.folderToggle), input, textarea, [contenteditable="true"]'))
      return;
    drag?.start(event, folder, 'folder');
  }
  const saved =
    tree.saved?.name === folder.name &&
    (tree.saved.id ? tree.saved.id === folder.id : tree.saved.parentId === (folder.parentId ?? null));
  const expandable =
    tree.index.hasContents(folder.id) ||
    (tree.editor?.kind === 'create' && tree.editor.id === folder.id);
  const Mark = saved ? Check : expanded ? FolderOpen : FolderClosed;
  function activate() {
    if (tree.searchActive) {
      const first = tree.firstChat(folder.id);
      if (first) history.selectSearchChat(first.id);
      else history.selectSearchFolder(folder.id);
    } else if (expandable) tree.toggle(folder.id);
  }
  return (
    <div
      onPointerDown={beginDrag}
      onContextMenu={(event) => {
        if (drag?.activeFolder === folder.id) event.preventDefault();
      }}
      onDragStart={(event) => event.preventDefault()}
      data-dragging={drag?.activeFolder === folder.id || undefined}
      data-moving={drag?.movingFolder === folder.id || undefined}
      data-moved={drag?.movedFolder === folder.id || undefined}
      className="folderRow"
      data-folder-drop={folder.id}
      data-saved={saved || undefined}
    >
      <button
        className="folderToggle"
        data-folder-id={folder.id}
        data-search-result={tree.searchActive || undefined}
        type="button"
        aria-expanded={expandable && !tree.searchActive ? expanded : undefined}
        aria-controls={expandable && !tree.searchActive ? controls : undefined}
        onClick={activate}
      >
        <ChevronRight
          className="folderChevron"
          data-empty={!expandable || undefined}
          aria-hidden="true"
        />
        <Mark aria-hidden="true" />
        <ListTitle title={folder.name} />
      </button>
      <FolderActions folder={folder} />
    </div>
  );
}
