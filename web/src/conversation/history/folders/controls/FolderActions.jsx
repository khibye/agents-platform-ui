import { useLocale } from '../../../../i18n';
import { Actions } from '../../../../ui/controls/menu/Actions';
import { useFolders } from '../state/context';

export function FolderActions({ folder }) {
  const { tree } = useFolders();
  const { t } = useLocale();
  const items = [
    {
      id: 'newFolder',
      label: t('folders:newSubfolder'),
      action: () => tree.create(folder.id),
    },
    {
      id: 'rename',
      label: t('folders:rename'),
      action: () => tree.edit({ kind: 'rename', id: folder.id }),
    },
    {
      id: 'moveFolder',
      opensDialog: true,
      label: t('folders:moveFolder'),
      action: () => tree.edit({ kind: 'move', id: folder.id, folder }),
    },
    {
      id: 'delete',
      opensDialog: true,
      label: t('folders:deleteFolder'),
      action: () => tree.edit({ kind: 'delete', id: folder.id, folder }),
    },
  ];
  return <Actions historyRow label={t('folders:options', { name: folder.name })} items={items} />;
}
