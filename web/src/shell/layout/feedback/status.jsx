import React from 'react';
import { X } from 'lucide-react';
import { Icon } from '../../../ui/controls/icon/button';
import { useWorkspace } from '../../state/context';
export function Notice() {
  const {
    session,
    appearance: { t },
  } = useWorkspace();
  if (!session.error) return null;
  return (
    <aside role="alert" className="serviceIssue">
      <span dir="auto">{t(session.error)}</span>
      <Icon icon={X} label={t('common:actions.dismiss')} click={() => session.setError('')} />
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
