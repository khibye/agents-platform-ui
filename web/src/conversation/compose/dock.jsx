import React, { useEffect } from "react";
import { useComposerSize } from "../../chat/composer/sizing/use-composer-size";
import { Queue } from "./queue/list";
import { Desk } from "./desk";
import { PausedInput } from "./input/review/paused";
export function ComposerDock({
  chat,
  t,
  he,
  agent,
  writer,
  feed,
  onComposerFocus,
  modal,
  commands,
}) {
  const approval = chat.state === "approval",
    editingMessage = Boolean(commands.messageEdit.editor),
    draft = commands.draft;
  useEffect(() => {
    const onEditControl = document.activeElement?.closest(".userMessageFooter");
    if (!approval && !modal && !editingMessage && !onEditControl)
      writer.current?.focus({ preventScroll: true });
  }, [approval, editingMessage]);
  useComposerSize(
    writer,
    feed,
    draft.text,
    [chat.id, approval, modal].join("/"),
  );
  return (
    <div
      onFocusCapture={onComposerFocus}
      className="dock"
      role="region"
      aria-label={t("chat:composer.region")}
    >
      <div inert={editingMessage || undefined}>
        <Queue chat={chat} commands={commands} />
      </div>
      {approval ? (
        <PausedInput
          agent={agent}
          text={draft.text}
          he={he}
          t={t}
          reason={
            editingMessage
              ? "chat:messageEdit.composerPaused"
              : "chat:composer.pendingReview"
          }
        />
      ) : (
        <Desk
          paused={editingMessage}
          writer={writer}
          text={draft.text}
          input={draft.input}
          he={he}
          t={t}
          agent={agent}
          chat={chat}
          editing={draft.editing}
          send={commands.send}
          control={commands.control}
          steer={() => commands.steer(null)}
          cancel={() => draft.cancel()}
        />
      )}
    </div>
  );
}
