// Legacy Agent Core streams use localized strings for this otherwise generic event.
const waitingNotices = new Set(['Working on your request.', 'הבקשה שלך בטיפול.']);

export function isWaitingNotice(message: string): boolean {
  return waitingNotices.has(message.trim());
}

export function liveMessage(message: string | undefined, translate: (key: string) => string) {
  return message?.trim() && !isWaitingNotice(message) ? message : translate('chat:run.working');
}
