import { ChevronDown } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { managementLinks } from '../../destinations';
import { Shortcut } from './Shortcut';

export function WorkspaceManagement({ visit }) {
  const { t } = useLocale();
  return (
    <details className="resourceMenu">
      <summary>
        {t('workspace:home.manage')}
        <ChevronDown />
      </summary>
      <div>
        {managementLinks.map((area) => (
          <Shortcut key={area} area={area} visit={visit} />
        ))}
      </div>
    </details>
  );
}
