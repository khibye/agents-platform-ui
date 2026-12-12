export function messageEditKeyboard(cancel, input) {
  return (event) => {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
      return;
    if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      const field = event.currentTarget;
      const start = field.selectionStart;
      input(
        field.value.slice(0, start) +
          "\n" +
          field.value.slice(field.selectionEnd),
      );
      requestAnimationFrame(() =>
        field.setSelectionRange(start + 1, start + 1),
      );
    }
  };
}
