import { useState } from 'react';

export function FolderReveal({ id, expanded, children }) {
  const [opened, setOpened] = useState(expanded);
  if (expanded && !opened) setOpened(true);
  return (
    <div
      id={id}
      className="folderReveal"
      data-expanded={expanded}
      inert={!expanded}
    >
      <div className="folderRevealBody">
        {opened && <div className="folderChildren">{children}</div>}
      </div>
    </div>
  );
}
