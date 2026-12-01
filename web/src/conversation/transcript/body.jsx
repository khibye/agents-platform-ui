import { UserMessage } from './messages/turn';
import { AssistantResponse } from './response/AssistantResponse';
import { transcriptRows } from './model/rows';

export function TranscriptBody({ chat, agent, control, account }) {
  const active = ['running', 'stopped', 'approval', 'failed'].includes(chat.state);
  const pending =
    active &&
    (chat.turns.length > 0 ||
      chat.progress.length > 0 ||
      chat.partial ||
      chat.interrupt ||
      chat.error);
  const rows = transcriptRows(chat.turns, Boolean(pending));
  const latestUser = rows.findLast((row) => row.kind === 'user');
  return rows.map((row, index) =>
    row.kind === 'user' ? (
      <UserMessage key={row.key} message={row.message} latest={row === latestUser} />
    ) : (
      <AssistantResponse
        key={row.key}
        message={row.message}
        agent={agent}
        run={index === rows.length - 1 ? chat : null}
        account={account}
        control={control}
      />
    ),
  );
}
