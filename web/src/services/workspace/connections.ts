import { services } from '../config';
import { HttpClient } from '../transport/http/client';
import { list, record, string } from '../transport/parse/validation';
import { agentImage } from '../../ui/icons/agent-avatar/source';
import { parseMcpTools } from './api';

export type McpHeader = { name: string; label: string; instructions: string; format: 'raw' | 'bearer' };
export type McpAuthentication = { mode: 'organizational_sso' | 'personal_headers'; headers: McpHeader[] };

const http = new HttpClient(services.workspace);
const root = '/v1/mcp-connections';
const path = (id: string) => root + '/' + encodeURIComponent(id);

function parseHeader(value: unknown): McpHeader {
  const header = record(value);
  if (header.format !== 'raw' && header.format !== 'bearer') throw new Error('Unsupported header format.');
  return {
    name: string(header.name), label: string(header.label),
    instructions: string(header.instructions), format: header.format,
  };
}

function parseAuthentication(value: unknown): McpAuthentication {
  const auth = record(value);
  if (auth.mode !== 'organizational_sso' && auth.mode !== 'personal_headers') throw new Error('Unsupported authentication mode.');
  return { mode: auth.mode, headers: list(auth.headers ?? []).map(parseHeader) };
}

function access(value: unknown) {
  const data = record(value);
  if (data.status !== 'ready' && data.status !== 'credentials_required') throw new Error('Unknown connection status.');
  return { status: data.status, headers: list(data.headers ?? []).map(parseHeader) };
}

export async function checkMcpConnection(endpoint: string, authentication: McpAuthentication,
  credentials?: Record<string, string>, signal?: AbortSignal) {
  const data = record(await http.json(root + '/check', 'POST', { endpoint, authentication, credentials }, signal));
  if (data.status !== 'ready' && data.status !== 'credentials_required' && data.status !== 'gateway_registration_required') {
    throw new Error('Unknown connection status.');
  }
  return { status: data.status, tools: parseMcpTools(data.tools ?? []) };
}

export const saveMcpConnection = (id: string, draft: {
  name: string; endpoint: string; authentication: McpAuthentication; image?: string | null;
  admins?: unknown[]; policies?: object;
}) => http.json(path(id), 'PUT', draft);
export const removeMcpConnection = (id: string) => http.json(path(id), 'DELETE');

export async function listMcpConnections(signal?: AbortSignal) {
  const data = record(await http.json(root, 'GET', undefined, signal));
  return list(data.connections).map(value => {
    const connection = record(value);
    return {
      id: string(connection.id), name: string(connection.name), endpoint: string(connection.endpoint),
      image: agentImage(connection.image), authentication: parseAuthentication(connection.authentication),
      chatAvailable: connection.chatAvailable === true,
      chatEndpoint: typeof connection.chatEndpoint === 'string' ? connection.chatEndpoint : null,
      creator: typeof connection.creator === 'string' ? connection.creator : undefined,
      creatorUpn: typeof connection.creatorUpn === 'string' ? connection.creatorUpn : undefined,
      canManage: connection.canManage === true,
      admins: Array.isArray(connection.admins) ? connection.admins : [],
      policies: connection.policies ? record(connection.policies) : {},
      revision: typeof connection.revision === 'number' ? connection.revision : undefined,
    };
  });
}

export async function mcpConnectionAccess(id: string, signal?: AbortSignal) {
  return access(await http.json(path(id) + '/access', 'GET', undefined, signal));
}

export async function saveMcpCredentials(id: string, values: Record<string, string>, signal?: AbortSignal) {
  return access(await http.json(path(id) + '/credentials', 'PUT', { values }, signal));
}
