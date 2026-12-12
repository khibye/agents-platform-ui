import React from 'react';
import { LoadingSkeleton } from './loading/LoadingSkeleton';
import { CircleCheck, X } from 'lucide-react';
import { Icon } from '../../../ui/controls/icon/button';
import { useWorkspace } from '../../state/context';
export function Notice() {
  const {
    session,
    chats,
    appearance: { t },
  } = useWorkspace();
  const notice = session.error ? { key: session.error, error: true } : chats.notice;
  if (!notice) return null;
  const confirmed = !notice.pending && !notice.error;
  const dismiss = session.error ? () => session.setError('') : chats.dismissNotice;
  const undo = !session.error && chats.undoArchive;
  return (
    <aside role={notice.error ? 'alert' : 'status'} className="serviceIssue">
      {confirmed && <CircleCheck key={notice.key} className="noticeConfirmed" aria-hidden="true" />}
      <span dir="auto">{t(notice.key)}</span>
      {undo && <button className="noticeUndo" onClick={undo}>{t('common:actions.undo')}</button>}
      {!notice.pending && <Icon icon={X} label={t('common:actions.dismiss')} click={dismiss} />}
    </aside>
  );
}
export function LoadingStatus({ chat = false }) {
  const {
    appearance: { t },
    session,
    signOut,
  } = useWorkspace();
  const label = chat ? t('chat:thread.loading') : t('common:boot.loadingWorkspace');
  return (
    <main aria-busy="true">
      <p role="status">{label}</p>
      <LoadingSkeleton />
      {session.error && (
        <div className="confirmButtons">
          <button onClick={() => session.guarded('reload', () => session.refresh())}>
            {t('common:actions.retry')}
          </button>
          <button onClick={signOut}>{t('common:account.signOut')}</button>
        </div>
      )}
    </main>
  );
}
