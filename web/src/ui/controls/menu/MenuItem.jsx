import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Archive, Download, FolderInput, FolderOutput, FolderPlus, Mic, Paperclip, Pencil, Share2, Trash2 } from 'lucide-react';

const icons = {
  rename: Pencil,
  newFolder: FolderPlus,
  moveFolder: FolderInput,
  move: FolderInput,
  unfile: FolderOutput,
  share: Share2,
  export: Download,
  archive: Archive,
  delete: Trash2,
  attach: Paperclip,
  voice: Mic,
};

export function MenuItem({ item, onSelect }) {
  const Icon = icons[item.id];
  return (
    <Dropdown.Item data-group-start={item.groupStart || undefined} disabled={item.disabled} onSelect={() => onSelect(item)}>
      {Icon && <Icon aria-hidden="true" />}
      {item.label}
    </Dropdown.Item>
  );
}
