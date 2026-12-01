import { useRef, useState } from 'react';
import { useLocale } from '../../../i18n';
import { useWorkspace } from '../../../shell/state/context';
import { folderChoices } from '../paths/folder-choices';
import { FolderDestination } from './Destination';
import './picker.css';

export function MoveChat({ target, close }) {
  const { session } = useWorkspace();
  const { locale, t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const list = useRef(null);
  if (!target) return <p role="status">{t('chat:thread.unavailable')}</p>;
  const current = target.folderId ?? null;
  const choices = folderChoices(session.folders, locale);

  async function choose(id) {
    if (id === current) return close();
    setBusy(true);
    const moved = await session.moveChat(target, id);
    if (!list.current) return;
    setBusy(false);
    if (moved) close();
    else setFailed(true);
  }

  return (
    <>
      <p className="folderMoveSubject" dir="auto">{target.title}</p>
      <div ref={list} className="folderDestinations" aria-busy={busy}>
        {[{ id: null, label: t('folders:unfiled') }, ...choices].map(({ id, label }) => (
          <FolderDestination key={id ?? ''} {...{ id, label, busy, choose }} current={id === current} />
        ))}
      </div>
      {!choices.length && <p className="folderMoveHelp">{t('folders:noDestinations')}</p>}
      {failed && <p role="alert">{t(session.error || 'errors:service.unavailable')}</p>}
    </>
  );
}
