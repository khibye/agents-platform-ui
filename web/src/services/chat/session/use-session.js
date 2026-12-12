import { useFolderActions } from '../folders/session/use-folder-actions';
import { threadCommands } from './requests/thread-commands';
import { useRequestGuard } from './requests/use-request-guard';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { errorKey } from '../../transport/http/error-key';
import { ChatApi } from '../api/client';
import { ThreadCache } from '../cache/thread-cache';
import { RunConnections } from '../streams/connections';
import { useRecovery } from '../streams/recovery';
import { useSelection } from './selection';
import { useServiceRefresh } from './poll';
import { WorkspaceApi } from '../../workspace/api';
import { useWorkspaceResources } from '../../workspace/resources';

export function useSession(selected) {
  const [api] = useState(() => new ChatApi()),
    [workspace] = useState(() => new WorkspaceApi()),
    [cache] = useState(() => new ThreadCache());
  const [error, setError] = useState('');
  const recovery = useRecovery(),
    resources = useWorkspaceResources(api, workspace, cache);
  const chats = useSyncExternalStore(cache.subscribe, cache.read);
  const report = useCallback((e, scope) => {
    if (e?.name !== 'AbortError') setError(errorKey(e, scope));
  }, []);
  const [streams] = useState(
    () =>
      new RunConnections(api, cache, (id, e) => {
        recovery.schedule(id);
        cache.invalidate(id);
        report(e);
      }),
  );
  useEffect(() => () => streams.close(), [streams]);
  useServiceRefresh(resources.refresh, report, streams.reconcile);
  useSelection(
    chats.find((chat) => chat.id === selected),
    { api, cache, streams, recovery, report },
  );
  const guarded = useRequestGuard(cache, resources.refresh, report, setError);
  const folderActions = useFolderActions(api, cache, guarded, resources.refresh, report);
  return {
    ...resources,
    ...folderActions,
    folders: cache.folders,
    chats,
    subscribeCompletions: cache.subscribeCompletions,
    error,
    setError,
    guarded,
    ...threadCommands(api, cache, streams),
  };
}
