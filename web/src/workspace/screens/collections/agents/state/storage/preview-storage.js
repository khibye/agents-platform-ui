import { parseEndpoint } from '../../endpoint';
import { normalizeGrant } from '../access';
import { bookstoreEndpoint } from '../tools';
import { normalizeAuthentication } from '../../authentication/definition';

export const key = 'tact:preview-agents:v2';

function read(key, fallback) {
  try {
    return JSON.parse(sessionStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function readAgent(agent) {
  if (typeof agent?.creator !== 'string' || typeof agent.id !== 'string' ||
      typeof agent.name !== 'string' || !Array.isArray(agent.admins)) return [];
  const endpoint = agent.endpoint || agent.connection?.endpoint ||
    (agent.connection?.catalogId === 'bookstore' ? bookstoreEndpoint : '');
  if (typeof endpoint !== 'string') return [];
  const admins = agent.admins.flatMap(grant => {
    const valid = normalizeGrant(grant?.type, grant?.value);
    return valid ? [valid] : [];
  });
  const { authentication, ...rest } = agent;
  const normalized = normalizeAuthentication(authentication);
  return [{ ...rest, endpoint, admins, ...(normalized && { authentication: normalized }) }];
}

export function loadPreview(subject) {
  const saved = read(key, null);
  const oldAgents = read('tact:preview-agents:v1', []);
  const rows = (Array.isArray(saved?.rows) ? saved.rows : Array.isArray(oldAgents) ? oldAgents : []).flatMap(readAgent);
  const imported = Array.isArray(saved?.imported) ? saved.imported : [];
  if (imported.includes(subject)) return { rows, imported };
  const legacy = read(`tact:mcp-preview:${encodeURIComponent(subject)}`, []);
  const existing = new Set(rows.filter(row => row.creator === subject).flatMap(row => [row.id, row.connection?.id]));
  const adopted = Array.isArray(legacy) ? legacy.flatMap(row => {
    if (typeof row?.id !== 'string' || existing.has(row.id) ||
        typeof row.name !== 'string' || typeof row.endpoint !== 'string') return [];
    const endpoint = parseEndpoint(row.endpoint);
    if (!endpoint) return [];
    return [{ ...row, creator: subject, endpoint, admins: [], policies: {} }];
  }) : [];
  return { rows: [...rows, ...adopted], imported: [...imported, subject] };
}
