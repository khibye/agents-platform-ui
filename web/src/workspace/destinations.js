import {
  Bell,
  Plug,
  Settings2,
  Workflow,
} from 'lucide-react';

export const managementLinks = ['Connections', 'Notifications'];
export const destinationIcons = {
  Connections: Plug,
  Preferences: Settings2,
  Notifications: Bell,
  Orchestration: Workflow,
};
export function workspaceName(area, t) {
  if (area === 'Message design') return t('messageDesign:title');
  return t(`workspace:destinations.${area}`);
}
