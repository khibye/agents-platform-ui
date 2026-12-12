import { useLocale } from '../../../../i18n';
import './paging.css';

export function HistoryBoundary({ paging, query, between = false }) {
  const { t } = useLocale();
  return <div className="historyBoundary">
    <button type="button" disabled={Boolean(paging.status)} onClick={() => paging.load(query, between ? 'gap' : 'older')}>
      {t(paging.status ? 'chat:paging.loadingOlder' : between ? 'chat:paging.loadBetween' : 'chat:paging.loadOlder')}
    </button>
  </div>;
}
export function HistoryLoading({ paging }) {
  const { t } = useLocale();
  if (!paging.status && !paging.failure) return null;
  return <div className="historyLoading" role={paging.failure ? 'alert' : 'status'}>
    {t(paging.failure ? 'chat:paging.failed' : paging.status === 'target' ? 'chat:paging.loadingTarget' : 'chat:paging.loadingOlder')}
    {paging.failure && <button type="button" onClick={paging.retry}>{t('chat:paging.retry')}</button>}
  </div>;
}
