import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { mcpConnectionAccess, saveMcpCredentials } from '../../../../services/workspace/connections';
import './connection.css';

export function ConnectMcp({ connection, t, onReady, onCancel, onPending, children }) {
  const [revision, retry] = useState(0);
  const [access, setAccess] = useState(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const notified = useRef(false);
  const heading = useRef(null);
  const title = useId();

  useEffect(() => {
    const controller = new AbortController();
    mcpConnectionAccess(connection.id, controller.signal)
      .then(result => { if (!controller.signal.aborted) setAccess(result); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [connection.id, revision]);

  useEffect(() => {
    if (access?.status === 'ready' && onReady && !notified.current) {
      notified.current = true;
      onReady();
    }
  }, [access, onReady]);

  useLayoutEffect(() => {
    if (access?.status === 'credentials_required') heading.current?.focus({ preventScroll: true });
  }, [access]);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    onPending?.(true);
    setError(false);
    try {
      const result = await saveMcpCredentials(connection.id, values);
      if (result.status === 'ready') setAccess(result);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setPending(false);
      onPending?.(false);
    }
  }

  if (access?.status === 'ready') return children ?? null;
  if (failed) return <div className="mcpConnect">
    <p role="alert">{t('common:agents.connectionUnavailable')}</p>
    <button className="taskButton" data-tone="outline" type="button" onClick={() => {
      setFailed(false);
      retry(value => value + 1);
    }}>{t('common:actions.retry')}</button>
    {onCancel && <button className="taskButton" data-tone="quiet" type="button" onClick={onCancel}>{t('common:actions.back')}</button>}
  </div>;
  if (!access) return <p role="status">{t('common:agents.checkingConnection')}</p>;

  return (
    <form className="mcpConnect" aria-labelledby={title} data-mutation-pending={pending} onSubmit={submit}>
      <h3 id={title} ref={heading} tabIndex={-1}>{t('common:agents.connectNamed', { name: connection.name })}</h3>
      <p>{t('common:agents.personalCredentials')}</p>
      {access.headers.map((header, index) => {
        const hint = title + '-' + index;
        return (
          <div className="mcpConnectField" key={header.name}>
            <label htmlFor={hint + '-value'}>{header.label}</label>
            <input id={hint + '-value'} aria-describedby={hint} type="password" name={header.name}
              autoComplete="new-password" spellCheck={false} dir="ltr" required maxLength={4096} />
            <small id={hint}>{header.instructions}</small>
          </div>
        );
      })}
      {error && <p role="alert">{t('common:agents.credentialRejected')}</p>}
      <div className="confirmButtons">
        {onCancel && <button className="taskButton" data-tone="quiet" type="button" disabled={pending} onClick={onCancel}>{t('common:actions.back')}</button>}
        <button className="taskButton" data-tone="primary" type="submit" disabled={pending}>{t('common:agents.connect')}</button>
      </div>
    </form>
  );
}
