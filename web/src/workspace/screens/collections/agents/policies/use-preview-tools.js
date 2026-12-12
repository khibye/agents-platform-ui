import { useEffect, useRef, useState } from 'react';
import { WorkspaceApi } from '../../../../../services/workspace/api';
import { checkMcpConnection } from '../../../../../services/workspace/connections';
import { previewSource } from '../state/tools';

const api = new WorkspaceApi();
const empty = [];

export function usePreviewTools(address, authentication, legacy) {
  const source = legacy ? previewSource(address) : null;
  const automatic = Boolean(address && (source || authentication?.mode === 'organizational_sso'));
  const personal = authentication?.mode === 'personal_headers';
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const pendingTest = useRef(null);

  useEffect(() => () => pendingTest.current?.abort(), [address, authentication]);
  useEffect(() => {
    if (!automatic) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const value = legacy
          ? { status: 'ready', tools: await api.mcpTools(source, controller.signal) }
          : await checkMcpConnection(address, authentication, undefined, controller.signal);
        if (!controller.signal.aborted) setResult({ address, authentication, attempt, ...value });
      } catch {
        if (!controller.signal.aborted) setResult({ address, authentication, attempt, status: 'failed' });
      }
    }, legacy ? 0 : 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [address, authentication, attempt, automatic, legacy, source]);

  async function test(credentials) {
    if (!address || !personal) return;
    pendingTest.current?.abort();
    const controller = new AbortController();
    pendingTest.current = controller;
    const identity = { address, authentication, attempt, checked: true };
    setResult({ ...identity, status: 'loading' });
    try {
      const value = await checkMcpConnection(address, authentication, credentials, controller.signal);
      if (!controller.signal.aborted) setResult({ ...identity, ...value });
    } catch {
      if (!controller.signal.aborted) setResult({ ...identity, status: 'failed' });
    } finally {
      if (pendingTest.current === controller) pendingTest.current = null;
    }
  }

  const current = result?.address === address && result.authentication === authentication &&
    result.attempt === attempt ? result : null;
  return {
    status: current?.status ?? (automatic ? 'loading' : legacy ? 'unsupported' : 'credentials_required'),
    tools: current?.tools ?? empty,
    checked: current?.checked === true,
    retry: automatic ? () => setAttempt(previous => previous + 1) : null,
    test,
  };
}
