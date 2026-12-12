import { useState } from 'react';
import { useLocale } from '../../../../i18n';
import { DestinationBrowser } from '../tree/DestinationBrowser';
import { useFolderMutation } from './use-folder-mutation';
import '../picker.css';

export function MoveDestination({
  folders,
  current,
  subject,
  perform,
  close,
  topLevel = false,
  error,
  onPending,
}) {
  const { locale, t } = useLocale();
  const [selected, select] = useState(current);
  const valid = selected === null ? topLevel : folders.some((folder) => folder.id === selected);
  const canMove = valid && selected !== current;
  const { form, busy, failed } = useFolderMutation(
    () => canMove && perform(selected),
    close,
    onPending,
  );
  return (
    <form className="folderMovePicker" {...form}>
      <p className="folderMoveSubject" dir="auto">
        {subject}
      </p>
      <DestinationBrowser {...{ folders, current, selected, select, busy, locale, t, topLevel }} />
      {failed && <p role="alert">{t(error || 'errors:service.unavailable')}</p>}
      <div className="confirmButtons folderMoveConfirm">
        <button className="taskButton" data-tone="quiet" type="button" disabled={busy} onClick={close}>
          {t('folders:cancel')}
        </button>
        <button type="submit" disabled={busy || !canMove}>
          {t('folders:move')}
        </button>
      </div>
    </form>
  );
}
