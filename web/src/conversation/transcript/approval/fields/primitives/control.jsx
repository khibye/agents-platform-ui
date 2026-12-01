import { EnumControl } from "./choice/select";
import { BasicInput } from "./input/basic";
import { useFieldFeedback } from "./validation/feedback";

export function PrimitiveControl({ field, value, change, id }) {
  const feedback = useFieldFeedback();
  const common = {
    id,
    required: field.required,
    name: field.key,
    "aria-label": field.label,
    "aria-invalid": Boolean(feedback.error),
    "aria-describedby": feedback.error ? id + "-error" : undefined,
    onInvalid: feedback.invalid,
  };
  return (
    <>
      {field.kind === "enum" ? (
        <EnumControl
          field={field}
          value={value}
          change={change}
          common={common}
          edited={feedback.edited}
        />
      ) : (
        <BasicInput
          field={field}
          value={value}
          change={change}
          common={common}
          edited={feedback.edited}
        />
      )}
      {feedback.error && (
        <small className="approvalFieldError" id={id + "-error"} role="status">
          {feedback.error}
        </small>
      )}
    </>
  );
}
