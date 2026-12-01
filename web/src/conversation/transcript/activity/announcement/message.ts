import type { Conversation } from '../../../../services/chat/schema/snapshot';

import { liveMessage } from '../status/message.ts';

export function runAnnouncement(
  run: Pick<Conversation, 'state' | 'progress'>,
  translate: (key: string) => string,
): string {
  switch (run.state) {
    case 'running':
      return liveMessage(run.progress.at(-1), translate);
    case 'approval':
      return translate('chat:approval.required');
    case 'completed':
      return translate('chat:run.completed');
    case 'stopped':
      return translate('chat:run.stopped');
    default:
      return '';
  }
}
