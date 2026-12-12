import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { restoreAnchor } from '../../../../chat/navigation/paging/anchors';
import { leaveEditedMessages, prepareEditMotion, revealEditedMessages } from './edit/edit-motion';

const enter = [
  { opacity: 0, translate: '0 6px' },
  { opacity: 1, translate: 'none' },
];
const exit = [
  { opacity: 1, translate: 'none' },
  { opacity: .12, translate: '0 -5px' },
];

export function exitTranscript(pane) {
  return pane.animate(exit, {
    duration: 95,
    easing: 'cubic-bezier(.4,0,1,1)',
    fill: 'forwards',
  });
}

export function useChatHandoff(surface, view) {
  const presented = useRef(view);
  const [shown, show] = useState(view.key);
  const firstOpen = useRef(true);
  const handoff = useRef(null);
  const switching = shown !== view.key && presented.current.phase === 'ready';
  const current = switching ? presented.current : view;
  const advance = useEffectEvent((edit) => {
    if (!switching) return;
    firstOpen.current = false;
    handoff.current = { edit };
    show(view.key);
  });

  useLayoutEffect(() => {
    if (switching) return;
    const previous = presented.current;
    presented.current = view;
    if (shown !== view.key) show(view.key);
    if (view.phase !== 'ready') return;
    const action = handoff.current;
    if (!action) return;
    handoff.current = null;
    const element = surface.current;
    const pane = element.querySelector('.transcript');
    action.edit?.anchors.some(anchor => restoreAnchor(pane, anchor));
    if (action.edit && element.ownerDocument.activeElement === element.ownerDocument.body) {
      element.querySelector('.writingDesk textarea:enabled')?.focus({ preventScroll: true });
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (action.edit) {
        revealEditedMessages(pane, action.edit.previousTops, previous.turns ?? []);
        return;
      }
      pane?.animate(enter, {
        duration: 190,
        easing: 'cubic-bezier(.2,.72,.28,1)',
      });
    }
  });

  useLayoutEffect(() => {
    if (!switching) return;
    const element = surface.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const pane = element.querySelector('.transcript');
    const edit = current.identity === view.identity ? prepareEditMotion(pane, view.turns ?? []) : null;
    if (media.matches || !pane || document.visibilityState === 'hidden') {
      advance(edit);
      return;
    }
    const motions = edit ? leaveEditedMessages(edit.departing) : [exitTranscript(pane)];
    if (!motions.length) {
      advance(edit);
      return;
    }
    Promise.all(motions.map(motion => motion.finished)).then(() => advance(edit), () => {});
    const stopForReducedMotion = () => { if (media.matches) advance(edit); };
    media.addEventListener('change', stopForReducedMotion);
    return () => {
      media.removeEventListener('change', stopForReducedMotion);
      motions.forEach(motion => motion.cancel());
    };
  }, [shown, switching, surface, view.key]);

  return { current, switching, firstOpen: firstOpen.current };
}
