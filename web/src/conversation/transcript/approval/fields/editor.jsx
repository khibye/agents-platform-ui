import { useState } from "react";
import { useLocale } from "../../../../i18n";
import { ArgumentField } from "./primitives/field";

export function ArgumentEditor({ action, value, change, onValidityChange, inert }) {
  const { t } = useLocale();
  const [validFields, setValidFields] = useState({});
  function validity(key, valid) {
    const next = { ...validFields, [key]: valid };
    setValidFields(next);
    onValidityChange?.(Object.values(next).every(Boolean));
  }

  if (!action.fields.length)
    return (
      <p className="approvalNoFields">{t("chat:approval.noEditableFields")}</p>
    );

  return (
    <div
      className="approvalFields"
      inert={inert}
      role="group"
      aria-label={t("chat:approval.arguments")}
    >
      {action.fields.map((field, index) => (
        <ArgumentField
          key={field.key}
          field={field}
          value={value?.[field.key]}
          change={(next) => change({ ...value, [field.key]: next })}
          validity={(valid) => validity(field.key, valid)}
          autoFocus={index === 0}
        />
      ))}
    </div>
  );
}
