import { useEffect, useEffectEvent, useState } from 'react';
import { LoadingSkeleton } from './loading/LoadingSkeleton';
import { CircleCheck, X } from 'lucide-react';
import { Icon } from '../../../ui/controls/icon/button';
import { useWorkspace } from '../../state/context';

const confirmationDuration = 5000;

function useNoticeExpiry(notice, dismiss) {
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const paused = hovered === notice || focused === notice;
  const expire = useEffectEvent((expected) => {
    if (expected === notice) dismiss();
  });

  useEffect(() => {
    if (!notice || notice.error || notice.pending || paused) return;
    const timer = setTimeout(() => expire(notice), confirmationDuration);
    return () => clearTimeout(timer);
  }, [notice, paused]);

  return {
    onMouseEnter: () => setHovered(notice),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setFocused(notice),
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
    },
  };
}

export function Notice() {
  const {
    session,
    chats,
    appearance: { t },
  } = useWorkspace();
  const notice = session.error ? { key: session.error, error: true } : chats.notice;
  const dismiss = session.error ? () => session.setError('') : chats.dismissNotice;
  const interaction = useNoticeExpiry(notice, dismiss);
  if (!notice) return null;
  const confirmed = !notice.pending && !notice.error;
  const undo = !session.error && chats.undoArchive;
  return (
    <aside role={notice.error ? 'alert' : 'status'} className="serviceIssue" {...interaction}>
      {confirmed && <CircleCheck key={notice.key} className="noticeConfirmed" aria-hidden="true" />}
      <span dir="auto">{t(notice.key)}</span>
      {undo && <button type="button" className="noticeUndo" onClick={undo}>{t('common:actions.undo')}</button>}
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
