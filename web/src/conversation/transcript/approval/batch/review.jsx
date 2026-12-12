import { ApprovalStatus } from "../status/label";
import React, { useState } from "react";
import { ActionChoice } from "./action";
import { decision, resume } from "../decision";
import { DecisionIcon } from "../status/feedback";

function reviewReady(entries) {
  return entries.every(
    ({ choice, value, valid }) =>
      choice && (choice !== "edit" || (value !== null && valid !== false)),
  );
}

export function BatchReview({ interrupt, command, t, region, pending }) {
  const [entries, set] = useState(() =>
    interrupt.actions.map((action) => ({
      action,
      choice: null,
      value: action.args,
    })),
  );
  const ready = reviewReady(entries);
  const update = (index, changes) =>
    set((previous) =>
      previous.map((entry, i) =>
        i === index ? { ...entry, ...changes } : entry,
      ),
    );
  function submit(event) {
    event.preventDefault();
    if (ready && !pending) {
      event.nativeEvent.submitter?.focus({ preventScroll: true });
      void command(
        resume(
          interrupt,
          entries.map(({ choice, action, value }) =>
            decision(choice, action, value),
          ),
        ),
      );
    }
  }
  return (
    <form ref={region} className="proposal batchReview" onSubmit={submit} aria-busy={!!pending}>
      <div className="request">
        <ApprovalStatus />
      </div>
      {entries.map((entry, i) => (
        <ActionChoice
          key={i}
          {...entry}
          inert={!!pending}
          choose={(choice) => update(i, { choice, valid: choice === entry.choice ? entry.valid : true })}
          change={(value) => update(i, { value })}
          validity={(valid) => update(i, { valid })}
        />
      ))}
      {interrupt.consequence && (
        <small dir="auto">{interrupt.consequence}</small>
      )}
      <button type="submit" className="approve" disabled={!ready} aria-disabled={!!pending || undefined}>
        <DecisionIcon pending={pending} />
        {t("chat:approval.confirmDecisions")}
      </button>
    </form>
  );
}
