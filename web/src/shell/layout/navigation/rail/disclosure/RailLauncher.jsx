import { PanelLeft, X } from 'lucide-react';
import { useLocale } from '../../../../../i18n';

export function RailLauncher({ disclosure }) {
  const { t } = useLocale();
  return (
    <button
      ref={disclosure.launcher}
      type="button"
      className="railLauncher"
      aria-label={t('common:navigation.pages')}
      aria-controls="workspace-pages"
      aria-expanded={disclosure.open}
      onClick={disclosure.toggle}
    >
      <span className="railLauncherIcon" aria-hidden="true">
        <PanelLeft />
        <X />
      </span>
    </button>
  );
}
