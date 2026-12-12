import React from "react";
import { useReviewEditor } from "./focus/use-review-editor";
import { BatchReview } from "./batch/review";
import { ApprovalSummary } from "./single/summary";
import { DecisionButtons } from "./single/choices";
import { EditProposal } from "./single/edit";
import { DecisionAnnouncement } from "./status/feedback";
import { useAcknowledgement } from "./focus/use-acknowledgement";
import { decision, resume } from "./decision";

export function Approval({ chat, command, account, t }) {
  const interrupt = chat.interrupt;
  const feedback = useAcknowledgement(interrupt.revision);
  const pending = feedback.choice;
  const editor = useReviewEditor(interrupt.revision);
  const [action] = interrupt.actions;
  function decide(type, args) {
    const send = () => command(resume(interrupt, [decision(type, action, args)]));
    return feedback.submit(type, type === "edit" ? () => editor.save(send) : send);
  }

  return (
    <>
      <DecisionAnnouncement pending={pending} t={t} />
      {interrupt.actions.length > 1 ? (
        <BatchReview
          key={interrupt.revision}
          region={editor.region}
          interrupt={interrupt}
          pending={pending}
          command={(payload) => feedback.submit("batch", () => editor.save(() => command(payload)))}
          t={t}
        />
      ) : (
        <section className="proposal" ref={editor.region} aria-busy={!!pending}>
          <ApprovalSummary
            action={action}
            account={account}
            consequence={interrupt.consequence}
            editing={editor.editing}
          />
          {editor.editing ? (
            <EditProposal
              action={action}
              pending={!!pending}
              save={(args) => decide("edit", args)}
              cancel={editor.cancel}
            />
          ) : (
            <DecisionButtons action={action} decide={decide} edit={editor.begin} pending={pending} />
          )}
        </section>
      )}
    </>
  );
}
