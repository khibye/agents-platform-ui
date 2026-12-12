import { useState, useRef, useEffect } from "react";
import { Check, FolderClosed, LoaderCircle, X } from "lucide-react";
import { useLocale } from "../../../../../i18n";

export function FolderNameForm({ initial = "", save, cancel, onSaved }) {
  const { t } = useLocale();
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  const saveLabel = t(
    saving ? "folders:acknowledgementSaving" : "folders:save",
  );
  const cancelLabel = t("folders:cancel");
  const input = useRef(null);
  const form = useRef(null);
  const dismiss = useRef(cancel);
  dismiss.current = cancel;
  const submitting = useRef(false);
  useEffect(() => {
    input.current.focus();
    input.current.setSelectionRange(initial.length, initial.length);
  }, [initial]);
  useEffect(() => {
    const outside = (event) => {
      if (!submitting.current && !form.current?.contains(event.target))
        dismiss.current({ restoreFocus: false });
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  async function submit(event) {
    event.preventDefault();
    const name = value.trim();
    if (submitting.current || !name) return;
    submitting.current = true;
    setSaving(true);
    try {
      if (await save(name)) {
        onSaved(name);
        cancel();
        return;
      }
      input.current?.focus();
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <form
      ref={form}
      className="folderNameForm"
      onSubmit={submit}
      aria-busy={saving}
    >
      <FolderClosed className="folderNameMark" aria-hidden="true" />
      <input
        ref={input}
        aria-label={t("folders:name")}
        placeholder={t("folders:name")}
        maxLength={120}
        value={value}
        readOnly={saving}
        dir="auto"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Escape" &&
            !submitting.current &&
            !event.nativeEvent.isComposing &&
            event.nativeEvent.keyCode !== 229
          )
            cancel();
        }}
      />
      <button
        type="submit"
        disabled={!value.trim() || saving}
        data-hint={saveLabel}
        aria-label={saveLabel}
      >
        {saving ? (
          <LoaderCircle className="folderSavingIcon" aria-hidden="true" />
        ) : (
          <Check aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={cancel}
        data-hint={cancelLabel}
        aria-label={cancelLabel}
      >
        <X />
      </button>
    </form>
  );
}
