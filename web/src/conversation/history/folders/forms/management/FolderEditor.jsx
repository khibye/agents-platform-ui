import { useEffect, useState } from 'react';
import { useFolders } from '../../state/context';
import { Overlay } from '../../../../dialogs/overlay';
import { MoveFolder } from './MoveFolder';
import { FolderOperation } from './FolderOperation';

export function FolderEditor() {
  const { session, tree } = useFolders();
  const [busy, setBusy] = useState(false);
  const { folder, kind } = tree.editor ?? {};
  const stale =
    folder &&
    !busy &&
    !session.folders.some((item) => item.id === folder.id && item.revision === folder.revision);
  function close() {
    tree.close({ restoreFocus: false });
  }
  useEffect(() => {
    if (stale) close();
  }, [stale]);
  const active = Boolean(folder && !stale);
  const props = { folder, close, busy, onPending: setBusy };
  return (
    <Overlay
      active={active}
      modal={kind === 'move' ? 'MoveFolder' : 'DeleteFolder'}
      blocked={busy}
      onClose={close}
    >
      {kind === 'move' ? <MoveFolder {...props} /> : <FolderOperation {...props} />}
    </Overlay>
  );
}
