import { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { LiveEdge } from './reading/live-edge';
import { observeTranscript } from './reading/observe';
import { useSendHandoff } from './reading/use-send-handoff';
import { latestUserKey } from './arrival/intent';

export function useTranscriptScroll(chat) {
  const feed = useRef(null);
  const observer = useRef(null);
  const [showJump, setShowJump] = useState(false);
  const [edge] = useState(() => new LiveEdge(setShowJump));
  const handoff = useSendHandoff(edge);
  const [sent, markSent] = useState(false);
  const [readerRevision, dismissPreview] = useReducer((value) => value + 1, 0);
  const latest = latestUserKey(chat.messageIndex, chat.turns);

  function attach() {
    handoff.reset();
    observer.current?.release();
    edge.attach();
  }

  function detach() {
    handoff.reset();
    edge.detach();
  }

  function bottom() {
    attach();
    dismissPreview();
    const complete = handoff.begin(feed.current, latest);
    return (accepted) => {
      if (accepted) markSent(true);
      complete(accepted);
    };
  }

  useLayoutEffect(() => {
    edge.receivedContent();
  }, [edge, chat.turns.length, chat.partial]);
  useLayoutEffect(() => {
    if (handoff.accept(latest)) markSent(true);
    if (feed.current) edge.sync(feed.current);
  }, [chat, edge, latest]);
  useLayoutEffect(() => {
    observer.current = observeTranscript(feed.current, edge, handoff.interrupt);
    return () => {
      handoff.reset();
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
    cancelHandoff: handoff.pointerDown,
    arrivalState: handoff.arrivalState,
    detach,
    attach,
    onScroll: handoff.observe,
    running: sent || ['running', 'stopped'].includes(chat.state),
  };
}
