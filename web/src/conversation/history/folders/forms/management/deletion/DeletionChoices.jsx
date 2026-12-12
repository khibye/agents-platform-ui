import './choices.css';

export function DeletionChoices({ recursive, choose, preview, previewFailed, refreshPreview, busy, t }) {
  const counts = preview && t('folders:deleteTreeSummary', {
    folders: t('folders:deleteFolderCount', { count: preview.folders }),
    chats: t('folders:deleteChatCount', { count: preview.chats }),
  });
  return (
    <fieldset className="folderDeletionChoices" disabled={busy}>
      <legend id="delete-folder-description">{t('folders:deleteContentsLabel')}</legend>
      <label>
        <input type="radio" name="deletion-mode" checked={!recursive} onChange={() => choose(false)}
          aria-describedby="folder-lift-hint" />
        {t('folders:deleteKeepContents')}
      </label>
      <p className="deleteNote" id="folder-lift-hint">{t('folders:deleteHint')}</p>
      <label>
        <input type="radio" name="deletion-mode" checked={recursive} onChange={() => choose(true)}
          aria-describedby="folder-recursive-hint" />
        {t('folders:deleteTreeOption')}
      </label>
      <p className="deleteNote" id="folder-recursive-hint">{t('folders:deleteTreeHint')}</p>
      <div className="folderDeletionPreview" inert={!recursive}>
        {recursive && (
          <>
            <p className="deleteNote" role="status">
              <span
                className="folderDeletionStatus"
                key={counts || (previewFailed ? 'failure' : 'loading')}
              >
                {counts || t(previewFailed ? 'folders:deletePreviewFailed' : 'folders:deletePreviewLoading')}
              </span>
            </p>
            {previewFailed && (
              <button className="taskButton" data-tone="quiet" type="button" onClick={refreshPreview}>
                {t('folders:deletePreviewRetry')}
              </button>
            )}
          </>
        )}
      </div>
    </fieldset>
  );
}
