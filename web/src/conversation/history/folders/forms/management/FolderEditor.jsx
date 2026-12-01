import { useLocale } from '../../../../../i18n';
import { useFolders } from '../../state/context';
import { MoveFolder } from './MoveFolder';
import { FolderOperation } from './FolderOperation';

export function FolderEditor({ folder }) {
  const { session, tree } = useFolders();
  const { t } = useLocale();
  if (tree.editor?.id !== folder.id) return null;
  if (tree.editor.kind === 'move') return <MoveFolder folder={folder} />;
  if (tree.editor.kind !== 'delete') return null;
  return (
    <FolderOperation
      focusCancel
      action={t('folders:deleteFolder')}
      perform={() => session.deleteFolder(folder)}
      close={tree.close}
    >
      <p>{t('folders:deleteHint', { name: folder.name })}</p>
    </FolderOperation>
  );
}
