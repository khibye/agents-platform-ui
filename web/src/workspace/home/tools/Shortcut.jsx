import { useLocale } from '../../../i18n';
import { destinationIcons, workspaceName } from '../../destinations';

export function Shortcut({ area, count, visit }) {
  const { t, formatNumber } = useLocale();
  const Icon = destinationIcons[area];
  return (
    <button onClick={() => visit(area)}>
      <Icon />
      {workspaceName(area, t)}
      {count > 0 && <sup>{formatNumber(count)}</sup>}
    </button>
  );
}
