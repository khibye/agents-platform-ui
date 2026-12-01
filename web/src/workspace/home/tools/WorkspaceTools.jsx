import { ChevronDown } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { managementLinks, utilityLinks } from '../../destinations';
import { Shortcut } from './Shortcut';

export function WorkspaceTools({ chats, visit }) {
  const { t } = useLocale();
  const pending = chats.filter((chat) => !chat.archived && chat.state === 'approval').length;
  return (
    <nav className="workspaceShortcuts" aria-label={t('workspace:home.tools')}>
      {utilityLinks.map((area) => (
        <Shortcut key={area} area={area} count={area === 'Approvals' ? pending : 0} visit={visit} />
      ))}
    </nav>
  );
}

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
