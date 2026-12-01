import { useId } from "react";
import { IntegerArgument } from "../integer";
import { PrimitiveControl } from "./control";
import { JsonValue } from "./json-value";

export function ArgumentField({ field, value, change, validity, autoFocus }) {
  const id = useId();
  const boundedInteger =
    field.kind === "integer" &&
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    Number.isFinite(field.min) &&
    Number.isFinite(field.max);
  return (
    <div className="approvalField">
      {field.kind === "json" ? null : boundedInteger ? (
        <span>{field.label}</span>
      ) : (
        <label htmlFor={id}>{field.label}</label>
      )}
      {field.kind === "json" ? (
        <JsonValue
          id={id}
          field={field}
          value={value}
          change={change}
          validity={validity}
          autoFocus={autoFocus}
        />
      ) : boundedInteger ? (
        <IntegerArgument field={field} amount={value} onChange={change} />
      ) : (
        <PrimitiveControl id={id} field={field} value={value} change={change} />
      )}
    </div>
  );
}
