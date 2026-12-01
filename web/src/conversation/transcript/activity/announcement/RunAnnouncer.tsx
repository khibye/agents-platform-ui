import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../../../../i18n';
import type { Conversation } from '../../../../services/chat/schema/snapshot';
import { runAnnouncement } from './message';
import './announcer.css';

export function RunAnnouncer({ chat }: { chat: Conversation }) {
  const { t } = useLocale();
  const message = runAnnouncement(chat, t);
  const previous = useRef(message);
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    // Historical results are already available in the transcript on entry.
    if (previous.current === message) return;
    previous.current = message;
    setAnnouncement(message);
  }, [message]);

  return (
    <span
      className="runAnnouncement"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      dir="auto"
    >
      {announcement}
    </span>
  );
}
