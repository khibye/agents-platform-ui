import React from "react";
import { TurnNavigator } from "../../chat/navigation/rail/TurnNavigator";
import { JumpToLatest } from "../../chat/navigation/latest/JumpToLatest";
import { RunAnnouncer } from "./activity/announcement/RunAnnouncer";
import { TranscriptBody } from "./body";
import { HistoryBoundary, HistoryLoading } from '../../chat/navigation/paging/presentation/HistoryBoundary';
export function TranscriptStage({
  scroll,
  chat,
  he,
  t,
  agent,
  account,
  commands,
  paging,
}) {
  const editInset = commands.messageEdit.editor?.position.inset;
  return (
    <div className="transcriptStage">
      <main
        className={"transcript" + (scroll.running ? " runningTranscript" : "")}
        tabIndex={0}
        aria-label={t("chat:thread.messages")}
        ref={scroll.feed}
        data-edit-inset={editInset == null ? undefined : ""}
        style={editInset == null ? undefined : { "--edit-top-inset": `${editInset}px` }}
        onScroll={scroll.onScroll}
        onPointerDownCapture={scroll.cancelHandoff}
      >
        {chat.messageWindows[0]?.hasBefore && <HistoryBoundary paging={paging} query={{ before: chat.messageWindows[0].start }} />}
        <TranscriptBody
          chat={chat}
          he={he}
          t={t}
          agent={agent}
          control={commands.control}
          messageEdit={commands.messageEdit}
          account={account}
          paging={paging}
        />
      </main>
      <HistoryLoading paging={paging} />
      <RunAnnouncer key={chat.id} chat={chat} />
      {scroll.showJump && (
        <JumpToLatest onJump={scroll.attach} feed={scroll.feed} />
      )}
      <TurnNavigator
        onJump={scroll.detach}
        revision={scroll.readerRevision}
        chat={chat}
        feed={scroll.feed}
        mark={commands.mark}
        ensure={paging.ensure}
      />
    </div>
  );
}
