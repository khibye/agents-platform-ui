import { CornerUpRight, PencilLine, Undo2 } from 'lucide-react';
import { useLocale } from '../../../../i18n';
import { Icon } from '../../../../ui/controls/icon/button';

export function EditControls({ item, draft, steerable, steer }) {
  const { t } = useLocale();
  const { editing, edit, cancel } = draft;
  if (item.editing) {
    return (
      <>
        <Icon icon={PencilLine} label={t('chat:queue.resumeEdit')} click={() => edit(item)} />
        <Icon icon={Undo2} label={t('chat:queue.cancelEdit')} click={() => cancel(item)} />
      </>
    );
  }
  return (
    <>
      {steerable && (
        <Icon icon={CornerUpRight} label={t('chat:queue.steer')} click={() => steer(item)} />
      )}
      {!editing && <Icon icon={PencilLine} label={t('chat:queue.edit')} click={() => edit(item)} />}
    </>
  );
}
