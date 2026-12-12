import {
  Plug,
  Workflow,
} from 'lucide-react';

export const managementLinks = ['Connections'];
export const destinationIcons = {
  Connections: Plug,
  Orchestration: Workflow,
};
export function workspaceName(area, t) {
  return t(`workspace:destinations.${area}`);
}
