import React, { useRef } from 'react';
import { useTurnCommands } from './actions/use-turn-commands';
import { ConversationHeading } from './history/heading';
import { useTranscriptScroll } from './transcript/scroll';
import { TranscriptStage } from './transcript/stage';
import { ComposerDock } from './compose/dock';
import { useHistoryPages } from '../chat/navigation/paging/use-history-pages';
import { useUserArrival } from './transcript/arrival/use-user-arrival';
export function Thread(props) {
  const { chat, agent, t, lang, modal, account } = props,
    he = lang === 'he';
  const writer = useRef(null),
    scroll = useTranscriptScroll(chat);
  const commands = useTurnCommands(props, writer, scroll);
  const paging = useHistoryPages(chat, scroll, props.session);
  useUserArrival(chat, scroll.feed, scroll.arrivalState);
  return (
    <>
      <ConversationHeading {...props} />
      <TranscriptStage {...{ scroll, chat, agent, account, t, he, commands, paging }} />
      <ComposerDock
        {...{ chat, agent, t, he, writer, modal, commands }}
        feed={scroll.feed}
        onComposerFocus={scroll.dismissPreview}
      />
    </>
  );
}
