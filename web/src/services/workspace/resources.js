import { IndexReader } from '../chat/cache/refresh/reader';
import { useCallback, useMemo, useRef, useState } from 'react';
import { listMcpConnections } from './connections';
import { services } from '../config';

function connectedAgent(connection) {
  const { id, name, image, chatAvailable } = connection;
  return {
    id, name, image, icon: 'plug', descriptions: {}, names: {},
    capabilities: chatAvailable ? ['chat'] : [],
    endpoint: chatAvailable ? connection.chatEndpoint || services.core + '/v1/chat/completions' : null,
    available: chatAvailable, connection,
  };
}

export function useWorkspaceResources(api, workspace, cache) {
  const [index] = useState(() => new IndexReader(api, cache));
  const [agents, setAgents] = useState([]),
    [ready, setReady] = useState(false);
  const [connections, setConnections] = useState([]);
  const connectionRequest = useRef(0);
  const [prefs, setPrefs] = useState({ language: 'en', appearance: 'light', revision: 0 });
  const refreshConnections = useCallback(async (signal) => {
    const request = ++connectionRequest.current;
    const registered = await listMcpConnections(signal);
    if (!signal?.aborted && request === connectionRequest.current) {
      setConnections(registered.map(connectedAgent));
    }
  }, []);
  const refresh = useCallback(
    async (signal, settings = true) => {
      const [, preferences, catalog] = await Promise.all([
        index.load(signal),
        settings ? workspace.preferences(signal) : null,
        settings ? workspace.agents(signal) : null,
        settings ? refreshConnections(signal).catch(() => null) : null,
      ]);
      if (signal?.aborted) return;
      if (preferences)
        setPrefs((previous) => (previous.revision > preferences.revision ? previous : preferences));
      if (catalog) setAgents(catalog);
      if (preferences && catalog) setReady(true);
    },
    [index, workspace, refreshConnections],
  );
  async function preference(changes) {
    const saved = await workspace.savePreferences(prefs.revision, changes);
    setPrefs((current) => (current.revision > saved.revision ? current : saved));
  }
  const catalog = useMemo(() => [...agents, ...connections], [agents, connections]);
  return { agents: catalog, prefs, ready, refresh, refreshConnections, preference };
}
