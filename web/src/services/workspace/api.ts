import { agentImage } from '../../ui/icons/agent-avatar/source';
import { services } from '../config';
import { HttpClient } from '../transport/http/client';
import { record, list, string, integer } from '../transport/parse/validation';

function preferences(value: unknown) {
  const p = record(value);
  if (
    !['en', 'he'].includes(String(p.language)) ||
    !['light', 'dark'].includes(String(p.appearance))
  )
    throw new Error('Unsupported workspace preferences.');
  return {
    language: String(p.language),
    appearance: String(p.appearance),
    revision: integer(p.revision),
  };
}
export class WorkspaceApi {
  private http = new HttpClient(services.workspace);
  async agents(signal?: AbortSignal) {
    const data = record(await this.http.json('/v1/agents', 'GET', undefined, signal));
    return list(data.agents).map((value) => {
      const agent = record(value),
        translations = record(agent.descriptions || {});
      return {
        id: string(agent.id),
        name: string(agent.name),
        description: string(agent.description),
        descriptions: translations,
        names: record(agent.names || {}),
        capabilities: list(agent.capabilities).map(string),
        endpoint: agent.endpoint === null ? null : string(agent.endpoint),
        available: agent.available === true,
        icon: String(agent.icon),
        image: agentImage(agent.image),
      };
    });
  }
  async mcpTools(source: 'office' | 'bookstore', signal?: AbortSignal) {
    const data = record(await this.http.json('/v1/mcp-tools/' + source, 'GET', undefined, signal));
    return parseMcpTools(data.tools);
  }
  async preferences(signal?: AbortSignal) {
    return preferences(await this.http.json('/v1/preferences', 'GET', undefined, signal));
  }
  async savePreferences(revision: number, changes: object) {
    return preferences(await this.http.json('/v1/preferences', 'PATCH', { revision, ...changes }));
  }
}

export function parseMcpTools(value: unknown) {
  return list(value).map(entry => {
    const tool = record(entry);
    const meta = tool._meta == null ? {} : record(tool._meta);
    const name = string(tool.name);
    if (!name.trim()) throw new Error('Invalid tool name.');
    const flag = (value: unknown) => typeof value === 'boolean' ? value : undefined;
    const limit = (value: unknown, max: number) =>
      typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max ? value : undefined;
    const reported = {
      dangerous: flag(meta.dangerous),
      evidence: flag(meta.evidence),
      timeout: limit(meta.timeout, 120),
      max_calls_per_run: limit(meta.max_calls_per_run, 100),
    };
    return { name, reported: Object.values(reported).some(value => value !== undefined) ? reported : undefined };
  });
}
