import { useLocale } from '../../../../i18n';
import { Approval } from '../../approval/review';

export function RunFeedback({ run, account, control }) {
  const { t } = useLocale();
  const review = run?.state === 'approval' && run.interrupt;
  return (
    <>
      {review && <Approval key={review.id} chat={run} account={account} command={control} t={t} />}
      {run?.error && <div role="alert" className="receipt" dir="auto">{run.error}</div>}
    </>
  );
}
