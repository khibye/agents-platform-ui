import React from 'react';
import { TurnNavigator } from '../../chat/navigation/rail/TurnNavigator';
import { JumpToLatest } from '../../chat/navigation/latest/JumpToLatest';
import { RunAnnouncer } from './activity/announcement/RunAnnouncer';
import { TranscriptBody } from './body';
export function TranscriptStage({ scroll, chat, he, t, agent, account, commands }) {
  return (
    <div className="transcriptStage">
      <main
        className={'transcript' + (scroll.running ? ' runningTranscript' : '')}
        tabIndex={0}
        aria-label={t('chat:thread.messages')}
        ref={scroll.feed}
        onScroll={scroll.onScroll}
      >
        <TranscriptBody
          chat={chat}
          he={he}
          t={t}
          agent={agent}
          control={commands.control}
          account={account}
        />
      </main>
      <RunAnnouncer key={chat.id} chat={chat} />
      {scroll.showJump && <JumpToLatest onJump={scroll.attach} feed={scroll.feed} />}
      <TurnNavigator
        onJump={scroll.detach}
        revision={scroll.readerRevision}
        chat={chat}
        feed={scroll.feed}
        mark={commands.mark}
      />
    </div>
  );
}
