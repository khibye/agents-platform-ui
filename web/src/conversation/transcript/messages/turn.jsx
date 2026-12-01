export function UserMessage({ message, latest }) {
  return (
    <div
      data-turn-anchor={message.key}
      data-latest-user={latest || undefined}
      dir="auto"
      className="question"
    >
      {message.user}
    </div>
  );
}
