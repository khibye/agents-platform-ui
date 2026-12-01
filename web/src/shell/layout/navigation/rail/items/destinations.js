import { LayoutGrid, MessagesSquare } from 'lucide-react';
import { destinationIcons, managementLinks, utilityLinks } from '../../../../../workspace/destinations';

export const groups = [
  ['Workspace', 'Single agent', 'Orchestration'],
  utilityLinks,
  managementLinks,
];

export const icons = {
  ...destinationIcons,
  Workspace: LayoutGrid,
  'Single agent': MessagesSquare,
};
