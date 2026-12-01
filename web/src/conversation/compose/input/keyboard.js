export function composerKeyboard({ input, cancel, editing }) {
  return (event) => {
    // Some IMEs dispatch the commit key after compositionend with the process-key code.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === 'Escape' && editing) {
      event.preventDefault();
      cancel();
      return;
    }
    if (event.key !== 'Enter') return;
    if (event.ctrlKey) {
      event.preventDefault();
      const writer = event.currentTarget,
        start = writer.selectionStart;
      input(writer.value.slice(0, start) + '\n' + writer.value.slice(writer.selectionEnd));
      requestAnimationFrame(() => writer.setSelectionRange(start + 1, start + 1));
    } else if (!event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    }
  };
}
