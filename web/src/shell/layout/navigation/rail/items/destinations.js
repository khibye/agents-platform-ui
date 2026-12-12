import { LayoutGrid, MessagesSquare } from 'lucide-react';
import { destinationIcons, managementLinks } from '../../../../../workspace/destinations';

export const groups = [
  ['Workspace', 'Single agent', 'Orchestration'],
  managementLinks,
];

export const icons = {
  ...destinationIcons,
  Workspace: LayoutGrid,
  'Single agent': MessagesSquare,
};
