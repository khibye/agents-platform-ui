import { useRef, useState } from 'react';

export function useFolderMutation(perform, close, onPending) {
  const [state, setState] = useState('idle');
  const pending = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setState('pending');
    onPending?.(true);
    try {
      if (await perform()) {
        close();
        return;
      }
      setState('failed');
    } catch {
      setState('failed');
    } finally {
      pending.current = false;
      onPending?.(false);
    }
  }

  const busy = state === 'pending';
  return {
    busy,
    failed: state === 'failed',
    form: { onSubmit: submit, 'aria-busy': busy, 'data-mutation-pending': busy || undefined },
  };
}
