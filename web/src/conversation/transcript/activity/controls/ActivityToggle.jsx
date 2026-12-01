import { ChevronRight, Clock3, ShieldX } from 'lucide-react';
import { useLocale } from '../../../../i18n';
import { LiveStatus } from '../status/LiveStatus';

export function ActivityToggle({ disclosure, regionId, message, rejected }) {
  const { t } = useLocale();
  const activity = t('chat:run.activity');
  const summary = rejected && !disclosure.expanded ? t('chat:approval.rejected') : '';
  const accessible = message ? t('chat:run.liveActivity', { message }) : activity;
  const label = summary && !message ? t('chat:approval.rejectedShort') : summary;
  const Icon = summary ? ShieldX : Clock3;

  return (
    <button
      type="button"
      className={message ? 'activityToggle live liveStatus' : 'activityToggle'}
      aria-label={summary ? [accessible, summary].join(' · ') : accessible}
      onClick={disclosure.toggle}
      aria-expanded={disclosure.expanded}
      aria-controls={regionId}
    >
      {message ? <LiveStatus message={message} /> : <Icon aria-hidden="true" />}
      <span className={message ? 'liveHint' : undefined}>{label || activity}</span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
}
