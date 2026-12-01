import { useState } from 'react';
import { useLocale } from '../../../../../i18n';

export function FolderOperation({
  children,
  action,
  perform,
  close,
  focusCancel,
}) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    if (await perform()) close();
    else setBusy(false);
  }
  return (
    <form
      className="folderOperation"
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      {children}
      <div>
        <button
          autoFocus={focusCancel}
          type="button"
          onClick={close}
          disabled={busy}
        >
          {t('folders:cancel')}
        </button>
        <button type="submit" disabled={busy}>
          {action}
        </button>
      </div>
    </form>
  );
}
