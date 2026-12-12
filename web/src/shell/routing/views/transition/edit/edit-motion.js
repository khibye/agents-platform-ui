import { captureReplacementAnchors } from '../../../../../chat/navigation/paging/anchors';

function visibleMessages(pane) {
  if (!pane) return [];
  const viewport = pane.getBoundingClientRect();
  return Array.from(pane.querySelectorAll('[data-turn-anchor], [data-message-anchor]')).flatMap(row => {
    const bounds = row.getBoundingClientRect();
    if (bounds.bottom <= viewport.top || bounds.top >= viewport.bottom) return [];
    return [{ row, key: row.dataset.turnAnchor ?? row.dataset.messageAnchor, top: bounds.top - viewport.top }];
  });
}

function withTime(row) {
  const time = row.nextElementSibling;
  return time?.matches('.transcriptSentTime') ? [row, time] : [row];
}

export function prepareEditMotion(pane, turns) {
  const current = visibleMessages(pane);
  const retained = new Set(turns.map(turn => turn.key));
  return {
    anchors: captureReplacementAnchors(pane),
    previousTops: new Map(current.map(({ key, top }) => [key, top])),
    departing: current.flatMap(({ row, key }) => retained.has(key) ? [] : withTime(row)),
  };
}

export function leaveEditedMessages(rows) {
  return rows.map(row => row.animate(
    [{ opacity: 1, translate: 'none' }, { opacity: .38, translate: '0 -3px' }],
    { duration: 105, easing: 'ease-in', fill: 'forwards' },
  ));
}

export function revealEditedMessages(pane, before, turns) {
  const retained = new Set(turns.map(turn => turn.key));
  for (const { row, key, top } of visibleMessages(pane)) {
    const previous = before.get(key);
    if (previous === undefined && retained.has(key)) continue;
    const delta = previous === undefined ? 5 : previous - top;
    if (previous !== undefined && Math.abs(delta) < 1) continue;
    for (const element of withTime(row)) {
      element.animate(
        [{ opacity: previous === undefined ? .65 : 1, translate: `0 ${delta}px` },
          { opacity: 1, translate: 'none' }],
        { duration: 180, easing: 'cubic-bezier(.2,.72,.28,1)' },
      );
    }
  }
}
