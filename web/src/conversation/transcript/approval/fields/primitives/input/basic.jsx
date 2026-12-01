export function BasicInput({ field, value, change, common, edited }) {
  if (field.kind === "boolean")
    return (
      <input
        {...common}
        required={false}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(event) => {
          edited(event);
          change(event.target.checked);
        }}
      />
    );

  const numeric = field.kind === "integer" || field.kind === "number";
  return (
    <input
      {...common}
      required={numeric || field.required}
      type={numeric ? "number" : "text"}
      dir="auto"
      min={field.min}
      max={field.max}
      step={field.kind === "integer" ? 1 : "any"}
      value={value ?? ""}
      onChange={(event) => {
        edited(event);
        change(
          numeric && event.target.value !== ""
            ? Number(event.target.value)
            : event.target.value,
        );
      }}
    />
  );
}
