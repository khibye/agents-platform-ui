import { lazy, Suspense, useState } from "react";
import { useLocale } from "../../../../../i18n";

const JsonEditor = lazy(() => import("../code/editor"));

export function JsonValue({ id, field, value, change, validity, autoFocus }) {
  const { t } = useLocale();
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [invalid, setInvalid] = useState(false);

  function edit(next) {
    setText(next);
    try {
      const parsed = JSON.parse(next);
      setInvalid(false);
      validity(true);
      change(parsed);
    } catch {
      setInvalid(true);
      validity(false);
    }
  }

  return (
    <>
      <Suspense
        fallback={
          <span className="codeLoading">
            {t("chat:approval.loadingEditor")}
          </span>
        }
      >
        <JsonEditor
          id={id}
          autoFocus={autoFocus}
          text={text}
          label={field.label}
          change={edit}
          invalid={invalid}
          errorId={id + "-error"}
        />
      </Suspense>
      {invalid && (
        <small className="approvalFieldError" id={id + "-error"} role="status">
          {t("chat:approval.invalidJson")}
        </small>
      )}
    </>
  );
}
