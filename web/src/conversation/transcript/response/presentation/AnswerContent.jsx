import { Answer } from '../../messages/answer';

export function AnswerContent({ message, partial, streaming }) {
  if (message) return <Answer turn={message} />;
  if (!partial) return null;
  return (
    <p className={streaming ? 'answer streamingAnswer' : 'answer'} dir="auto">
      {partial}
    </p>
  );
}
