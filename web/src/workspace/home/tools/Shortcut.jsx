import { useLocale } from '../../../i18n';
import { destinationIcons, workspaceName } from '../../destinations';

export function Shortcut({ area, visit }) {
  const { t } = useLocale();
  const Icon = destinationIcons[area];
  return (
    <button onClick={() => visit(area)}>
      <Icon />
      {workspaceName(area, t)}
    </button>
  );
}
