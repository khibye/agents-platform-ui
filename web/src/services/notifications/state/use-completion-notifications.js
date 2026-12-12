import { useEffect, useRef } from 'react';
import { DesktopCompletions } from '../delivery/desktop';
import { notificationScope, notificationSettings } from './settings';
import { useNotificationSettings } from './use-settings';

export function useCompletionNotifications(account, session, route, appearance) {
  const scope = notificationScope(account.subject);
  const settings = useNotificationSettings(scope);
  const current = useRef(null);
  current.current = {
    enabled: () => notificationSettings(scope).enabled,
    select: route.select,
    title: () => appearance.t('notifications:notificationTitle'),
    body: id => appearance.t('notifications:notificationBody', {
      agent: session.agents.find(agent => agent.id === id)?.name || id,
    }),
  };

  useEffect(() => {
    if (!('Notification' in window) || !window.isSecureContext) return;
    const delivery = new DesktopCompletions(scope, () => current.current, settings.report);
    const release = delivery.attention.connect();
    const unsubscribe = session.subscribeCompletions(delivery.receive);
    return () => {
      unsubscribe();
      release();
      delivery.close();
    };
  }, [scope, session.subscribeCompletions, settings.report]);

  return settings;
}
