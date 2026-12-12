import { useEffect, useRef } from 'react';
import { expectArrival } from '../transcript/arrival/intent';

export function useStartTurn({ chat, agent, lang, session, onCreate }) {
  const newId = useRef(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return async function start(prompt) {
    const creating = chat.id === 'draft';
    const id = creating ? (newId.current ??= crypto.randomUUID()) : chat.id;
    const accepted = await session.submit(id, agent, prompt, lang);
    if (creating) {
      // Only an active draft needs to carry the arrival across a route change.
      // Acknowledgements after navigation must reopen as ordinary history.
      if (mounted.current) {
        expectArrival(id);
        onCreate(id);
      }
      if (chat.title) await session.metadata(accepted, { title: chat.title });
    }
  };
}
