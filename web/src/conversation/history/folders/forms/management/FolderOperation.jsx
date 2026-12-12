import { Folder } from 'lucide-react';
import { useLocale } from '../../../../../i18n';
import { useFolderMutation } from '../../../../folders/picker/operation/use-folder-mutation';
import { useFolders } from '../../state/context';
import { FolderDialog } from './dialog/FolderDialog';

export function FolderOperation({ folder, close, onPending }) {
  const { t } = useLocale();
  const { session } = useFolders();
  const action = t('folders:deleteFolder');
  const { form, busy, failed } = useFolderMutation(
    () => session.deleteFolder(folder),
    close,
    onPending,
  );
  return (
    <FolderDialog title={action} close={close} destructive busy={busy}>
      <form {...form}>
        <p className="deleteTarget" dir="auto">
          <Folder aria-hidden="true" />
          {folder.name}
        </p>
        <p className="deleteNote" id="delete-folder-description">
          {t('folders:deleteHint')}
        </p>
        {failed && <p role="alert">{t(session.error || 'errors:service.unavailable')}</p>}
        <div className="confirmButtons">
          <button type="button" data-cancel onClick={close} disabled={busy}>
            {t('folders:cancel')}
          </button>
          <button type="submit" className="destructive" disabled={busy}>
            {action}
          </button>
        </div>
      </form>
    </FolderDialog>
  );
}
