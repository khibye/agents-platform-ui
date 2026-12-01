import { useEffect, useRef } from 'react';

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
      if (mounted.current) onCreate(id);
      if (chat.title) await session.metadata(accepted, { title: chat.title });
    }
  };
}
