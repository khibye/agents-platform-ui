import { Check, Folder, Inbox } from 'lucide-react';

export function FolderDestination({ id, label, current, busy, choose }) {
  const Icon = id === null ? Inbox : Folder;
  return (
    <button
      className="option folderDestination"
      type="button"
      disabled={busy}
      aria-current={current || undefined}
      onClick={() => choose(id)}
    >
      <Icon aria-hidden="true" />
      <bdi>{label}</bdi>
      {current && <Check className="currentFolder" aria-hidden="true" />}
    </button>
  );
}
