import { Check, X } from "lucide-react";
import { useState } from "react";
import { useLocale } from "../../../../i18n";
import { useArgumentFocus } from "../focus/use-argument-focus";
import { ArgumentEditor } from "../fields/editor";

import { DecisionIcon } from "../status/feedback";

export function EditProposal({ action, save, cancel, pending }) {
  const { t } = useLocale();
  const [args, change] = useState(action.args);
  const [valid, setValid] = useState(true);
  const form = useArgumentFocus(true);

  function submit(event) {
    event.preventDefault();
    if (!pending && args !== null && valid) {
      event.nativeEvent.submitter?.focus({ preventScroll: true });
      void save(args);
    }
  }

  return (
    <form
      ref={form}
      className="inlineQty"
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault();
          if (!pending) cancel();
        }
      }}
    >
      <ArgumentEditor
        action={action}
        value={args}
        change={change}
        onValidityChange={setValid}
        inert={pending}
      />
      <div className="approvalEditActions">
        <button className="taskButton" data-tone="quiet" type="button" onClick={cancel} disabled={pending}>
          <X aria-hidden="true" />
          {t("common:actions.cancel")}
        </button>
        <button type="submit" className="saveEdit" disabled={args === null || !valid} aria-disabled={pending || undefined}>
          <DecisionIcon pending={pending} icon={Check} />
          {t("common:actions.save")}
        </button>
      </div>
    </form>
  );
}
