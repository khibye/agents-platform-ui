import { IndexReader } from '../chat/cache/refresh/reader';
import { useCallback, useState } from 'react';
export function useWorkspaceResources(api, workspace, cache) {
  const [index] = useState(() => new IndexReader(api, cache));
  const [agents, setAgents] = useState([]),
    [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState({ language: 'en', appearance: 'light', revision: 0 });
  const refresh = useCallback(
    async (signal, settings = true) => {
      const [, preferences, catalog] = await Promise.all([
        index.load(signal),
        settings ? workspace.preferences(signal) : null,
        settings ? workspace.agents(signal) : null,
      ]);
      if (signal?.aborted) return;
      if (preferences)
        setPrefs((previous) => (previous.revision > preferences.revision ? previous : preferences));
      if (catalog) setAgents(catalog);
      if (preferences && catalog) setReady(true);
    },
    [index, workspace],
  );
  async function preference(changes) {
    const saved = await workspace.savePreferences(prefs.revision, changes);
    setPrefs((current) => (current.revision > saved.revision ? current : saved));
  }
  return { agents, prefs, ready, refresh, preference };
}
