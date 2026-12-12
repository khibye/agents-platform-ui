import { FolderDestination } from '../Destination';

export function DestinationBranches({ parent = null, depth = 0, ...tree }) {
  const { view, expanded, toggle, current, selected, busy, choose, t } = tree;
  const children = view.index.children(parent);
  if (!children.length) return null;
  return (
    <ul className="folderDestinationBranches" data-indent={(depth > 0 && depth <= 4) || undefined}>
      {children.map(({ id, name }) => (
        <li key={id}>
          <FolderDestination
            id={id}
            label={name}
            path={view.paths.get(id)}
            current={id === current}
            selected={id === selected}
            busy={busy}
            choose={choose}
            t={t}
            expandable={view.index.children(id).length > 0}
            expanded={expanded.has(id)}
            toggle={() => toggle(id)}
          />
          {expanded.has(id) && <DestinationBranches {...tree} parent={id} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}
