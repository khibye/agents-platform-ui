import { createPortal } from 'react-dom';
import { useLocale } from '../../../../../i18n';

function announcement(drag) {
  if (drag.result === 'failed') return drag.error || 'errors:service.unavailable';
  if (drag.kind === 'folder') return drag.busy ? 'folders:dragFolderSaving' : 'folders:dragFolderSaved';
  return drag.busy ? 'folders:dragSaving' : 'folders:dragSaved';
}

export function DragFeedback({ drag }) {
  const { t } = useLocale();
  const failed = drag.result === 'failed';
  return (
    <>
      {drag.dragging &&
        createPortal(
          <div className="folderDragLabel" data-folder-drag-label aria-hidden="true" dir="auto">
            {drag.title}
          </div>,
          document.body,
        )}
      {(drag.busy || drag.result) && (
        <span
          className={failed ? 'folderDragError' : 'folderAnnouncement'}
          role={failed ? 'alert' : 'status'}
        >
          {t(announcement(drag))}
        </span>
      )}
    </>
  );
}
