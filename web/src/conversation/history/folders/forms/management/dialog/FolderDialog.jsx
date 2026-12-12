import { Trash2, X } from 'lucide-react';
import { useLocale } from '../../../../../../i18n';
import { Icon } from '../../../../../../ui/controls/icon/button';

export function FolderDialog({ title, close, destructive, busy, children }) {
  const { t } = useLocale();
  return (
    <section className="contextPanel folderManagementDialog">
      {destructive && (
        <span className="deleteSymbol">
          <Trash2 aria-hidden="true" />
        </span>
      )}
      <div className="panelTitle">
        <h2 id="panel-heading" tabIndex={-1}>
          {title}
        </h2>
        <Icon
          icon={X}
          label={t('common:actions.close')}
          click={busy ? undefined : close}
          disabled={busy}
        />
      </div>
      {children}
    </section>
  );
}
