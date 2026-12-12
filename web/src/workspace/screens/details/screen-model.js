import {
  ChartNoAxesColumn,
  Globe2,
  Mail,
  Palette,
  ShieldCheck,
  Workflow,
} from 'lucide-react';

export const screenRows = {
  Orchestration: { performance: ChartNoAxesColumn, correspondence: Mail, briefing: Workflow },
  Preferences: { language: Globe2, appearance: Palette, account: ShieldCheck },
};
export function screenValue(area, row, t, { dark, principal }) {
  if (area !== 'Preferences') return t(`workspace:screens.${area}.rows.${row}.value`);
  if (row === 'account') return principal.upn;
  if (row === 'language') return t('workspace:status.language');
  return t(dark ? 'workspace:status.dark' : 'workspace:status.light');
}
