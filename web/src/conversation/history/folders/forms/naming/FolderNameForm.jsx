import { useState, useRef, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { useLocale } from '../../../../../i18n';

export function FolderNameForm({ initial = '', save, cancel }) {
  const { t } = useLocale();
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  const input = useRef(null);
  useEffect(() => {
    input.current.focus();
    input.current.setSelectionRange(initial.length, initial.length);
  }, [initial]);
  async function submit(event) {
    event.preventDefault();
    if (saving || !value.trim()) return;
    setSaving(true);
    if (await save(value.trim())) cancel();
    else {
      setSaving(false);
      input.current?.focus();
    }
  }
  return (
    <form className="folderNameForm" onSubmit={submit}>
      <input
        ref={input}
        aria-label={t('folders:name')}
        placeholder={t('folders:name')}
        maxLength={120}
        value={value}
        readOnly={saving}
        dir="auto"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.nativeEvent.isComposing)
            cancel();
        }}
      />
      <button
        type="submit"
        disabled={!value.trim() || saving}
        aria-label={t('folders:save')}
      >
        <Check />
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={cancel}
        aria-label={t('folders:cancel')}
      >
        <X />
      </button>
    </form>
  );
}
