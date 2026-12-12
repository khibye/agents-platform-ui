import { useLocale } from '../../../i18n';
import { useWorkspace } from '../../../shell/state/context';
import { MoveDestination } from './operation/MoveDestination';

export function MoveChat({ target, close, onPending }) {
  const { session } = useWorkspace();
  const { t } = useLocale();
  if (!target) return <p role="status">{t('chat:thread.unavailable')}</p>;
  function perform(id) {
    const chat = session.chats.find((item) => item.id === target.id);
    if (!chat || !session.folders.some((folder) => folder.id === id)) return false;
    return session.moveChat(chat, id);
  }
  return (
    <MoveDestination
      folders={session.folders}
      current={target.folderId ?? null}
      onPending={onPending}
      subject={target.title}
      perform={perform}
      close={close}
      error={session.error}
    />
  );
}
