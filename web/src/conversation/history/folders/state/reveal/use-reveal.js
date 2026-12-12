import { useState } from 'react';
import { settledExpansion } from './policy';

export function useBranchReveal(index, setExpanded, setSearchBranches) {
  const [revealed, setRevealed] = useState(new Set());
  function reveal(id) {
    setRevealed((previous) => new Set([...previous, id]));
  }
  function retainReveal(destination) {
    setRevealed(new Set(index.ancestors(destination)));
  }
  function settleReveal(destination = null) {
    setRevealed(new Set());
    if (!destination) return;
    setExpanded((previous) => settledExpansion(previous, index, destination));
    const ancestors = new Set(index.ancestors(destination));
    setSearchBranches((previous) => ({ ...previous,
      collapsed: new Set([...previous.collapsed].filter((id) => !ancestors.has(id))),
    }));
  }
  return { revealed, reveal, retainReveal, settleReveal };
}
