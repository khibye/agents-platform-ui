import { UserMessage } from "./messages/turn";
import { AssistantResponse } from "./response/AssistantResponse";
import { transcriptRows } from "./model/rows";
import { messageDayStarts } from "./model/chronology";
import { MessageDay, SentTime, useLocalDay } from "./chronology/MessageChronology";
import { Fragment } from 'react';
import { HistoryBoundary } from '../../chat/navigation/paging/presentation/HistoryBoundary';

export function TranscriptBody({ chat, agent, control, account, messageEdit, paging }) {
  const today = useLocalDay();
  const active = ["running", "stopped", "approval", "failed"].includes(
    chat.state,
  );
  const pending =
    active &&
    (chat.turns.length > 0 ||
      chat.progress.length > 0 ||
      chat.partial ||
      chat.interrupt ||
      chat.error);
  const rows = transcriptRows(chat.turns, Boolean(pending));
  const dayStarts = messageDayStarts(rows);
  const latestUser = rows.findLast((row) => row.kind === "user");
  const content = rows.map((row, index) => {
    const gap = chat.messageWindows.findIndex(window => window.first === row.message?.position);
    const message =
    row.kind === "user" ? (
      <UserMessage
        key={row.key}
        message={row.message}
        latest={row === latestUser}
        edit={messageEdit}
        hasQueued={chat.queue.length > 0}
      />
    ) : (
      <AssistantResponse
        key={row.key}
        message={row.message}
        agent={agent}
        run={index === rows.length - 1 ? chat : null}
        account={account}
        control={control}
      />
    );
    return <Fragment key={row.key}>
      {gap > 0 && <HistoryBoundary paging={paging} between query={{ after: chat.messageWindows[gap - 1].end }} />}
      {dayStarts[index] != null && <MessageDay sentAt={dayStarts[index]} today={today} />}
      {message}
      {row.message?.sentAt != null && <SentTime sentAt={row.message.sentAt} kind={row.kind} />}
    </Fragment>;
  });
  const orphan = messageEdit?.editor?.original;
  return (
    <>
      {content}
      {orphan && !chat.turns.some((turn) => turn.key === orphan.key) && (
        <UserMessage
          message={orphan}
          edit={messageEdit}
          available={false}
          hasQueued={chat.queue.length > 0}
        />
      )}
    </>
  );
}
