export function draftWidth(pane, row, text, chrome, editor, hasError) {
  const { position, closing, original } = editor;
  const style = getComputedStyle(row);
  const bounds = getComputedStyle(pane);
  const content =
    pane.clientWidth -
    parseFloat(bounds.paddingLeft) -
    parseFloat(bounds.paddingRight);
  const maxFraction =
    parseFloat(style.getPropertyValue("--message-max-width")) / 100;
  const readableLimit = parseFloat(
    style.getPropertyValue("--message-edit-limit"),
  );
  const limit = Math.min(
    content * maxFraction,
    Math.max(position.width, readableLimit),
  );
  const inputWidth =
    editor.text === original.user
      ? position.width
      : Math.max(position.width, Math.ceil(text + chrome + 2));
  const desired = hasError ? limit : inputWidth;
  const required = Math.min(limit, closing ? position.originalWidth : desired);
  const target =
    closing || required <= position.width
      ? required
      : Math.min(limit, required + 16);
  return { required, target };
}
