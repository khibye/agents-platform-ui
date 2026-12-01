import { useState } from 'react';
import { folderChoices } from '../../../../folders/paths/folder-choices';
import { useLocale } from '../../../../../i18n';
import { useFolders } from '../../state/context';
import { FolderOperation } from './FolderOperation';

export function MoveFolder({ folder }) {
  const { locale, t } = useLocale();
  const { session, tree } = useFolders();
  const options = folderChoices(session.folders, locale).filter(
    (item) => !tree.index.ancestors(item.id).includes(folder.id),
  );
  const [target, choose] = useState(folder.parentId ?? '');
  return (
    <FolderOperation
      action={t('folders:move')}
      close={tree.close}
      perform={() => session.moveFolder(folder, target || null)}
    >
      <label className="folderDestination">
        {t('folders:destination')}
        <select
          autoFocus
          value={target}
          onChange={(event) => choose(event.target.value)}
        >
          <option value="">{t('folders:topLevel')}</option>
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
    </FolderOperation>
  );
}
