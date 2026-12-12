import { useArgumentFocus } from "../focus/use-argument-focus";
import React from "react";
import { useLocale } from "../../../../i18n";
import { ArgumentEditor } from "../fields/editor";
import { ApprovalFacts } from "../fields/display/facts";
import { Check, SlidersHorizontal, X } from "lucide-react";
const icons = { approve: Check, edit: SlidersHorizontal, reject: X };
const labels = {
  approve: "chat:approval.approve",
  edit: "common:actions.edit",
  reject: "chat:approval.reject",
};
export function ActionChoice({
  action,
  choice,
  choose,
  value,
  change,
  validity,
  inert,
}) {
  const { t } = useLocale();
  const group = useArgumentFocus(choice === "edit");
  return (
    <fieldset ref={group} className="batchAction" inert={inert}>
      <legend dir="auto">{action.title}</legend>
      {action.subtitle && <small dir="auto">{action.subtitle}</small>}
      {choice !== "edit" && <ApprovalFacts action={action} />}
      <div className="buttons">
        {action.allowed
          .filter((key) => key in labels)
          .map((key) => {
            const Icon = icons[key];
            return (
              <button
                key={key}
                type="button"
                disabled={inert}
                data-review-edit={key === "edit" ? "" : undefined}
                aria-pressed={choice === key}
                onClick={() => choose(key)}
              >
                <Icon aria-hidden="true" />
                {t(labels[key])}
              </button>
            );
          })}
      </div>
      {choice === "edit" && (
        <ArgumentEditor
          action={action}
          value={value}
          change={change}
          onValidityChange={validity}
        />
      )}
    </fieldset>
  );
}
