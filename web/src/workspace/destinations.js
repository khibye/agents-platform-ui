import {
  Bell,
  Brain,
  CalendarDays,
  ChartColumn,
  Plug,
  Settings2,
  ShieldCheck,
  Workflow,
} from 'lucide-react';

export const utilityLinks = ['Approvals', 'Schedules', 'Memory', 'Reports'];
export const managementLinks = ['Connections', 'Notifications'];
export const destinationIcons = {
  Approvals: ShieldCheck,
  Schedules: CalendarDays,
  Memory: Brain,
  Reports: ChartColumn,
  Connections: Plug,
  Preferences: Settings2,
  Notifications: Bell,
  Orchestration: Workflow,
};
export function workspaceName(area, t) {
  return t(`workspace:destinations.${area}`);
}
