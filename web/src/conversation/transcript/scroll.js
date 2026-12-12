import { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { LiveEdge } from './reading/live-edge';
import { observeTranscript } from './reading/observe';
import { useSendHandoff } from './reading/use-send-handoff';

export function useTranscriptScroll(chat) {
  const feed = useRef(null);
  const observer = useRef(null);
  const [showJump, setShowJump] = useState(false);
  const [edge] = useState(() => new LiveEdge(setShowJump));
  const handoff = useSendHandoff(edge);
  const [sent, markSent] = useState(false);
  const [readerRevision, dismissPreview] = useReducer((value) => value + 1, 0);

  function attach() {
    observer.current?.release();
    edge.attach();
  }

  function bottom() {
    attach();
    dismissPreview();
    markSent(true);
    handoff.begin();
    if (feed.current) {
      feed.current.scrollTo({ top: feed.current.scrollHeight, behavior: 'instant' });
      edge.sync(feed.current);
    }
  }

  useLayoutEffect(() => {
    edge.receivedContent();
  }, [edge, chat.turns.length, chat.partial]);
  useLayoutEffect(() => {
    if (feed.current) edge.sync(feed.current);
  }, [chat, edge]);
  useLayoutEffect(() => {
    observer.current = observeTranscript(feed.current, edge);
    return () => {
      observer.current.dispose();
      observer.current = null;
    };
  }, [edge]);
  return {
    feed,
    showJump,
    bottom,
    readerRevision,
    dismissPreview,
    cancelHandoff: handoff.cancel,
    detach: edge.detach,
    attach,
    onScroll: handoff.observe,
    running: sent || ['running', 'stopped'].includes(chat.state),
  };
}
