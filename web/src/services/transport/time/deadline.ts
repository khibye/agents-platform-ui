/** After streaming headers arrive, the caller still owns cancellation of the response body. */
export async function withDeadline<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  parent?: AbortSignal,
  milliseconds = 25_000,
  keepLinked = false,
): Promise<T> {
  parent?.throwIfAborted();
  const controller = new AbortController();
  const cancel = () => controller.abort(parent?.reason);
  parent?.addEventListener('abort', cancel, { once: true });
  const expired = new DOMException('The service did not respond in time.', 'TimeoutError');
  const timer = setTimeout(() => controller.abort(expired), milliseconds);
  let completed = false;
  let rejectAbort: () => void = () => {};
  try {
    const interrupted = new Promise<never>((_, reject) => {
      rejectAbort = () => reject(controller.signal.reason);
      controller.signal.addEventListener('abort', rejectAbort, { once: true });
    });
    const value = await Promise.race([interrupted, operation(controller.signal)]);
    completed = true;
    return value;
  } finally {
    clearTimeout(timer);
    controller.signal.removeEventListener('abort', rejectAbort);
    if (!keepLinked || !completed) parent?.removeEventListener('abort', cancel);
  }
}
