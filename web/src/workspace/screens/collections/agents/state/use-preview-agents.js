import { useRef, useState } from 'react';
import { agentImage } from '../../../../../ui/icons/agent-avatar/source';
import { removeMcpConnection, saveMcpConnection } from '../../../../../services/workspace/connections';
import { parseEndpoint } from '../endpoint';
import { canManageAgent, normalizeGrant } from './access';
import { validPolicies } from './tools';
import { key, loadPreview } from './storage/preview-storage';

export function usePreviewAgents(account, catalog, refreshConnections) {
  const [preview, setPreview] = useState(() => loadPreview(account.subject));
  const current = useRef(preview);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [registryUnavailable, setRegistryUnavailable] = useState(false);
  const connections = catalog.flatMap(row => row.connection ? [row.connection] : []);
  const registered = connections.filter(row => row.canManage && row.creator);
  const registeredIds = new Set(connections.map(row => row.id));

  function editable(id) {
    const agent = registered.find(row => row.id === id);
    if (agent || registeredIds.has(id)) return agent;
    const legacy = current.current.rows.find(row => row.id === id);
    return canManageAgent(legacy, account) ? legacy : undefined;
  }

  async function refreshRegistered() {
    try {
      await refreshConnections();
      setRegistryUnavailable(false);
    } catch {
      setRegistryUnavailable(true);
    }
  }

  function commit(update) {
    const next = { ...current.current, rows: update(current.current.rows) };
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      setStorageUnavailable(true);
    }
    current.current = next;
    setPreview(next);
  }

  async function save(draft, id) {
    const previous = id && editable(id);
    if (id && !previous) return false;
    const name = draft.name.trim();
    const endpoint = parseEndpoint(draft.endpoint);
    if (!name || name.length > 80 || !endpoint ||
        !validPolicies(draft.tools, draft.policies)) return false;
    const creator = previous ? previous.creator : account.subject;
    const admins = creator === account.subject ?
      draft.admins.map(({ type, value }) => normalizeGrant(type, value)).filter(Boolean) : previous.admins;
    const authentication = draft.authentication;
    const keep = draft.keepPolicies && previous?.endpoint === endpoint &&
      JSON.stringify(previous.authentication ?? null) === JSON.stringify(authentication);
    const agent = {
      id: previous && (!authentication || registeredIds.has(id)) ? previous.id : draft.newId,
      creator, name, endpoint, admins, image: agentImage(draft.image),
      creatorUpn: creator === account.subject ? account.upn : previous?.creatorUpn,
      policies: keep ? (previous.policies ?? {}) : draft.policies,
      ...(authentication && { authentication }),
      revision: (previous?.revision ?? 0) + 1,
    };
    if (authentication) {
      await saveMcpConnection(agent.id, { name, endpoint, authentication, admins, image: agent.image, policies: agent.policies });
      if (previous && !registeredIds.has(id)) commit(rows => rows.filter(row => row.id !== id));
      await refreshRegistered();
    } else commit(rows => rows.map(row => row.id === id ? agent : row));
    return true;
  }

  async function remove(id) {
    const agent = editable(id);
    if (!agent) return false;
    if (agent.authentication) {
      await removeMcpConnection(id);
      await refreshRegistered();
    }
    if (!registeredIds.has(id)) commit(rows => rows.filter(row => row.id !== id));
    return true;
  }

  const legacy = preview.rows.filter(row => !registeredIds.has(row.id) && canManageAgent(row, account));
  return { rows: [...registered, ...legacy], save, remove, storageUnavailable, registryUnavailable };
}
