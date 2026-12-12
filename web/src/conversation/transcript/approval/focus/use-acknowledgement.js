import { useRef, useState } from "react";

export function useAcknowledgement(revision) {
  const pending = useRef(null);
  const [request, setRequest] = useState(null);
  const choice = request?.revision === revision ? request.choice : null;

  async function submit(choice, action) {
    if (pending.current) return false;
    const current = { choice, revision };
    pending.current = current;
    setRequest(current);
    try {
      return await action();
    } finally {
      pending.current = null;
      setRequest(null);
    }
  }

  return { choice, submit };
}
