import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { captureAnchor, restoreAnchor } from './anchors';

export function useHistoryPages(chat, scroll, session) {
  const latest = useRef({ chat, session });
  latest.current = { chat, session };
  const pending = useRef(null);
  const anchor = useRef(null);
  const [status, setStatus] = useState(null);
  const [failure, setFailure] = useState(null);
  useEffect(() => () => pending.current?.abort(), []);
  useLayoutEffect(() => {
    if (!anchor.current) return;
    restoreAnchor(scroll.feed.current, anchor.current);
    anchor.current = null;
  }, [chat.turns, scroll.feed]);

  async function load(query, kind = 'older') {
    if (pending.current) return false;
    const abort = new AbortController();
    pending.current = abort;
    setStatus(kind); setFailure(null);
    scroll.detach();
    try {
      const { chat, session } = latest.current;
      const accepted = await session.loadMessages(chat, query, abort.signal, () => {
        anchor.current = captureAnchor(scroll.feed.current);
      });
      if (!accepted) throw new Error('History changed.');
      return true;
    } catch (error) {
      anchor.current = null;
      if (error.name !== 'AbortError') setFailure({ query, kind });
      return false;
    } finally {
      if (pending.current === abort) { pending.current = null; setStatus(null); }
    }
  }
  useEffect(() => {
    const pane = scroll.feed.current;
    if (!pane) return;
    let previous = pane.scrollTop;
    function onScroll() {
      const upward = pane.scrollTop < previous;
      previous = pane.scrollTop;
      const first = latest.current.chat.messageWindows[0];
      if (upward && pane.scrollTop < 100 && first?.hasBefore && !pending.current)
        void load({ before: first.start });
    }
    pane.addEventListener('scroll', onScroll, { passive: true });
    return () => pane.removeEventListener('scroll', onScroll);
  }, [chat.id, scroll.feed]);
  async function ensure(key) {
    if (latest.current.chat.turns.some(turn => turn.key === key)) return true;
    return load({ around: key }, 'target');
  }
  return { status, failure, load, ensure, retry: () => failure && load(failure.query, failure.kind) };
}
