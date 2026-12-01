export function EnumControl({ field, value, change, common, edited }) {
  return (
    <select
      {...common}
      value={value ?? ""}
      onChange={(event) => {
        edited(event);
        change(
          field.options.find((option) => String(option) === event.target.value),
        );
      }}
    >
      {field.options.map((option) => (
        <option key={String(option)} value={option}>
          {String(option)}
        </option>
      ))}
    </select>
  );
}
