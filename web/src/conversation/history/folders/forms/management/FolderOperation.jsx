import { Folder } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocale } from '../../../../../i18n';
import { useWorkspace } from '../../../../../shell/state/context';
import { useFolderMutation } from '../../../../folders/picker/operation/use-folder-mutation';
import { useFolders } from '../../state/context';
import { FolderDialog } from './dialog/FolderDialog';
import { DeletionChoices } from './deletion/DeletionChoices';

export function FolderOperation({ folder, close, onPending }) {
  const { t } = useLocale();
  const { session } = useFolders();
  const { route, chats } = useWorkspace();
  const latestView = useRef(null);
  const [recursive, setRecursive] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [previewRequest, setPreviewRequest] = useState(0);
  const { previewFolderDeletion } = session;
  const title = t('folders:deleteFolder');

  useLayoutEffect(() => {
    latestView.current = { route, chats: chats.chats };
    return () => { latestView.current = null; };
  }, [route, chats.chats]);

  useEffect(() => {
    if (!recursive) return;
    const request = new AbortController();
    previewFolderDeletion(folder, request.signal).then((scope) => {
      if (!request.signal.aborted) setPreview(scope);
    }, () => {
      if (!request.signal.aborted) setPreviewFailed(true);
    });
    return () => request.abort();
  }, [folder, recursive, previewRequest, previewFolderDeletion]);

  function resetPreview() {
    setPreview(null);
    setPreviewFailed(false);
  }

  function refreshPreview() {
    resetPreview();
    setPreviewRequest((value) => value + 1);
  }

  function choose(value) {
    resetPreview();
    setRecursive(value);
  }

  async function perform() {
    if (!recursive) return session.deleteFolder(folder);
    if (!preview) return false;
    const removed = await session.deleteFolderTree(folder, preview.scope);
    if (!removed) {
      refreshPreview();
      return false;
    }
    const current = latestView.current;
    if (current && removed.chatIds.includes(current.route.id)) {
      const next = current.chats.find((chat) => !chat.archived && !removed.chatIds.includes(chat.id));
      current.route.nav('Single agent', next?.id ?? null, true);
      current.route.sidebar(true);
    }
    return true;
  }

  const { form, busy, failed } = useFolderMutation(perform, close, onPending);
  const canSubmit = !recursive || Boolean(preview);
  return (
    <FolderDialog title={title} close={close} destructive busy={busy}>
      <form {...form} onSubmit={(event) => canSubmit ? form.onSubmit(event) : event.preventDefault()}>
        <p className="deleteTarget" dir="auto">
          <Folder aria-hidden="true" />
          {folder.name}
        </p>
        <DeletionChoices
          recursive={recursive}
          choose={choose}
          preview={preview}
          previewFailed={previewFailed}
          refreshPreview={refreshPreview}
          busy={busy}
          t={t}
        />
        {failed && (
          <p className="deleteNote folderDeletionError" role="alert">
            {t(recursive ? 'folders:deleteTreeFailed' : session.error || 'errors:service.unavailable')}
          </p>
        )}
        <div className="confirmButtons">
          <button className="taskButton" data-tone="quiet" type="button" data-cancel onClick={close} disabled={busy}>
            {t('folders:cancel')}
          </button>
          <button className="taskButton" data-tone="danger" type="submit" disabled={busy || !canSubmit}>
            <span className="folderDeletionLabel">
              <span data-active={!recursive} aria-hidden={recursive}>{title}</span>
              <span data-active={recursive} aria-hidden={!recursive}>{t('folders:deleteTreeConfirm')}</span>
            </span>
          </button>
        </div>
      </form>
    </FolderDialog>
  );
}
