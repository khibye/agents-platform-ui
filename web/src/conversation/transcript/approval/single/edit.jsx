import { Check, X } from "lucide-react";
import { useState } from "react";
import { useLocale } from "../../../../i18n";
import { useArgumentFocus } from "../focus/use-argument-focus";
import { ArgumentEditor } from "../fields/editor";

export function EditProposal({ action, save, cancel }) {
  const { t } = useLocale();
  const [args, change] = useState(action.args);
  const [valid, setValid] = useState(true);
  const form = useArgumentFocus(true);

  function submit(event) {
    event.preventDefault();
    if (args !== null && valid) void save(args);
  }

  return (
    <form
      ref={form}
      className="inlineQty"
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault();
          cancel();
        }
      }}
    >
      <ArgumentEditor
        action={action}
        value={args}
        change={change}
        onValidityChange={setValid}
      />
      <div className="approvalEditActions">
        <button type="button" onClick={cancel}>
          <X aria-hidden="true" />
          {t("common:actions.cancel")}
        </button>
        <button className="saveEdit" disabled={args === null || !valid}>
          <Check aria-hidden="true" />
          {t("common:actions.save")}
        </button>
      </div>
    </form>
  );
}
