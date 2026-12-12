import { Check, ChevronRight, Folder } from 'lucide-react';
import { ListTitle } from '../../../ui/titles/list/ListTitle';

export function FolderDestination({
  id,
  label,
  path,
  current,
  selected,
  busy,
  choose,
  expanded,
  toggle,
  expandable,
  t,
}) {
  return (
    <div className="folderDestinationRow">
      {expandable ? (
        <button
          className="pickerBranchToggle"
          type="button"
          disabled={busy}
          aria-label={t(expanded ? 'folders:collapseFolder' : 'folders:expandFolder', { name: label })}
          aria-expanded={expanded}
          onClick={toggle}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      ) : (
        <span className="pickerBranchSpacer" />
      )}
      <button
        className="option folderDestination"
        type="button"
        disabled={busy}
        aria-label={path}
        aria-current={current || undefined}
        aria-pressed={selected}
        onClick={() => choose(id)}
      >
        <Folder aria-hidden="true" />
        <ListTitle title={label} />
        {selected && <Check className="currentFolder" aria-hidden="true" />}
      </button>
    </div>
  );
}
