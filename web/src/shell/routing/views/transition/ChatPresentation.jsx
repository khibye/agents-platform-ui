import { useRef } from 'react';
import { useChatHandoff } from './use-chat-handoff';
import './chat-presentation.css';

export function ChatPresentation({ identity, phase, generation, entry, turns, children }) {
  const surface = useRef(null);
  const view = { key: JSON.stringify([identity, phase, generation]), identity, phase, entry, turns, children };
  const { current, switching, firstOpen } = useChatHandoff(surface, view);
  return (
    <div
      ref={surface}
      className="chatPresentation"
      data-chat-identity={current.identity}
      data-entry={current.entry}
      data-first-open={firstOpen && current.phase === 'ready' ? '' : undefined}
      inert={switching || undefined}
    >
      {current.children}
    </div>
  );
}
