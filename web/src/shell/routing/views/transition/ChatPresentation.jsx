import './chat-presentation.css';

/** A new identity replaces the old view immediately; only the new surface enters. */
export function ChatPresentation({ identity, entry, children }) {
  return <div key={identity} className="chatPresentation" data-chat-identity={identity} data-entry={entry}>{children}</div>;
}
