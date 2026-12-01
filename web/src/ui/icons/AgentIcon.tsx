import { Blocks, ChartNoAxesColumn, LibraryBig, Mail, MessageCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const symbols = new Map<string, LucideIcon>([
  ['analytics', ChartNoAxesColumn],
  ['books', LibraryBig],
  ['mail', Mail],
  ['messages', MessageCircle],
]);

/** Catalogs can add a system before it has a dedicated icon. */
export function AgentIcon({ name }: { name: string }) {
  const Icon = symbols.get(name) ?? Blocks;
  return <Icon aria-hidden="true" />;
}
