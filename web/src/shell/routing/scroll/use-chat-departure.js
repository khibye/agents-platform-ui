import { useLayoutEffect, useRef } from 'react';
import { exitTranscript } from '../views/transition/use-chat-handoff';

export function useChatDeparture(locationKey) {
  const pending = useRef(null);
  function cancel() {
    pending.current?.cancel();
    pending.current = null;
  }
  useLayoutEffect(() => cancel, [locationKey]);

  return function beforeNavigation(leavingChat, navigate) {
    cancel();
    const pane = leavingChat && document.querySelector('.chatPresentation .transcript');
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    if (!pane || media.matches || document.visibilityState === 'hidden') {
      navigate();
      return;
    }

    const motion = exitTranscript(pane);
    let committed = false;
    const finish = () => {
      if (committed || pending.current?.animation !== motion) return;
      committed = true;
      navigate();
    };
    const reduce = () => { if (media.matches) finish(); };
    media.addEventListener('change', reduce);
    pending.current = {
      animation: motion,
      cancel() {
        media.removeEventListener('change', reduce);
        motion.cancel();
      },
    };
    motion.finished.then(finish, () => {});
  };
}
