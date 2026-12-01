import {
  BookOpen,
  CircleSmall,
  Link2,
  ListChecks,
  PackageSearch,
  Search,
  Wrench,
} from 'lucide-react';
import { useLocale } from '../../../../../i18n';

const tools = new Map([
  ['search_books', Search],
  ['get_book', BookOpen],
  ['get_inventory', PackageSearch],
  ['reserve_book', ListChecks],
  ['get_reservation', ListChecks],
  ['book_evidence', Link2],
  ['inventory_evidence', Link2],
  ['reservation_evidence', Link2],
]);

export function ActivityStep({ step }) {
  const { t } = useLocale();
  const tool = step.kind === 'tool';
  const icon = tool && tools.get(step.value);
  const Icon = icon || (tool ? Wrench : CircleSmall);
  let label = step.value;
  if (icon) label = t(`chat:activity.tools.${step.value}`);
  else if (tool) label = step.value.replace(/[_-]+/g, ' ');

  return (
    <li className="activityStep">
      <Icon aria-hidden="true" />
      <span dir="auto">{label}</span>
      {step.count > 1 && <small>{t('chat:activity.calls', { count: step.count })}</small>}
    </li>
  );
}
