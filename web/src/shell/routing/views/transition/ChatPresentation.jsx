import './chat-presentation.css';

/** A new identity replaces the old view immediately; only the new surface enters. */
export function ChatPresentation({ identity, children }) {
  return <div key={identity} className="chatPresentation" data-chat-identity={identity}>{children}</div>;
}
