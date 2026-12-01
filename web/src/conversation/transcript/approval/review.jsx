import React from "react";
import { useReviewEditor } from "./focus/use-review-editor";
import { BatchReview } from "./batch/review";
import { ApprovalSummary } from "./single/summary";
import { DecisionButtons } from "./single/choices";
import { EditProposal } from "./single/edit";
import { decision, resume } from "./decision";
export function Approval({ chat, command, account, t }) {
  const interrupt = chat.interrupt;
  const editor = useReviewEditor(interrupt.revision);
  if (interrupt.actions.length > 1)
    return (
      <BatchReview
        key={interrupt.revision}
        region={editor.region}
        interrupt={interrupt}
        command={(payload) => editor.save(() => command(payload))}
        t={t}
      />
    );
  const [action] = interrupt.actions;
  const decide = (type, args) =>
    command(resume(interrupt, [decision(type, action, args)]));
  return (
    <section className="proposal" ref={editor.region}>
      <ApprovalSummary
        action={action}
        account={account}
        consequence={interrupt.consequence}
        editing={editor.editing}
      />
      {editor.editing ? (
        <EditProposal
          action={action}
          save={(args) => editor.save(() => decide("edit", args))}
          cancel={editor.cancel}
        />
      ) : (
        <DecisionButtons action={action} decide={decide} edit={editor.begin} />
      )}
    </section>
  );
}
