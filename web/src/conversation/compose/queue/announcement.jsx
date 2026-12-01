import { useLocale } from '../../../i18n';

export function QueueAnnouncement({ position, total }) {
  const { t } = useLocale();
  return (
    <span className="queueAnnouncement" role="status" aria-atomic="true">
      {position > 0 && t('chat:queue.reorderPosition', { position, total })}
    </span>
  );
}
