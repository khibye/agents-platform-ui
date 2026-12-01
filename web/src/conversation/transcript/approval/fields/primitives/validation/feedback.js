import { useState } from "react";
import { useLocale } from "../../../../../../i18n";

export function useFieldFeedback() {
  const { t } = useLocale();
  const [error, setError] = useState("");

  function invalid(event) {
    event.preventDefault();
    const input = event.currentTarget;
    setError(
      t(
        input.validity.valueMissing
          ? "chat:approval.requiredValue"
          : "chat:approval.invalidValue",
      ),
    );
    if (input === input.form?.querySelector(":invalid")) input.focus();
  }

  function edited(event) {
    if (error) setError(event.currentTarget.validity.valid ? "" : error);
  }

  return { error, invalid, edited };
}
