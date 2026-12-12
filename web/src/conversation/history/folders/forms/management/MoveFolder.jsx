import { useLocale } from '../../../../../i18n';
import { useFolders } from '../../state/context';
import { parentChoices, folderMoveTarget } from '../../../../folders/placement/policy';
import { MoveDestination } from '../../../../folders/picker/operation/MoveDestination';
import { FolderDialog } from './dialog/FolderDialog';

export function MoveFolder({ folder, close, busy, onPending }) {
  const { t } = useLocale();
  const { session } = useFolders();
  const choices = parentChoices(session.folders, folder.id);
  function perform(parentId) {
    const latest = folderMoveTarget(session.folders, folder.id, parentId);
    return latest ? session.moveFolder(latest, parentId) : false;
  }
  return (
    <FolderDialog title={t('folders:moveFolder')} close={close} busy={busy}>
      <MoveDestination
        folders={choices}
        current={folder.parentId ?? null}
        subject={folder.name}
        perform={perform}
        close={close}
        onPending={onPending}
        topLevel
        error={session.error}
      />
    </FolderDialog>
  );
}
