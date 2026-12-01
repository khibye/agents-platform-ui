import { FolderPlus } from 'lucide-react';
import { useLocale } from '../../../../i18n';

export function NewFolderButton({ onCreate }) {
  const { t } = useLocale();
  const label = t('folders:newFolder');
  return (
    <button
      className="ico newFolderTrigger"
      type="button"
      aria-label={label}
      data-hint={label}
      onClick={onCreate}
    >
      <FolderPlus aria-hidden="true" />
    </button>
  );
}
