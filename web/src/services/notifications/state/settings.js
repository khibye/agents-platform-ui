export function notificationScope(subject) {
  return `tact:notifications:${encodeURIComponent(subject)}`;
}

export function notificationSettings(scope) {
  const supported = window.isSecureContext && 'Notification' in window;
  const permission = supported ? Notification.permission : 'default';
  try {
    return {
      supported, permission,
      enabled: supported && permission === 'granted' && localStorage.getItem(`${scope}:enabled`) === 'true',
      error: null,
    };
  } catch {
    return { supported, permission, enabled: false, error: 'storageUnavailable' };
  }
}
