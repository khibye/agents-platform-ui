export const authLimit = 8;
export const defaultAuthentication = { mode: 'organizational_sso', headers: [] };
export const emptyHeader = { name: '', label: '', instructions: '', format: 'raw' };
const reserved = new Set([
  'accept', 'accept-encoding', 'connection', 'content-encoding', 'content-length', 'content-type',
  'cookie', 'expect', 'forwarded', 'host', 'keep-alive', 'last-event-id', 'origin',
  'proxy-authenticate', 'proxy-authorization', 'referer', 'set-cookie', 'te', 'trailer',
  'transfer-encoding', 'upgrade', 'user-agent',
]);
const reservedPrefix = /^(?:mcp-|x-forwarded-|x-litellm-|x-mcp-|x-tact-)/;

export function normalizeAuthentication(value) {
  if (value?.mode === 'organizational_sso') return defaultAuthentication;
  if (value?.mode !== 'personal_headers' || !Array.isArray(value.headers) ||
      value.headers.length < 1 || value.headers.length > authLimit) return null;

  const headers = value.headers.map(header => ({
    name: String(header?.name ?? '').trim(),
    label: String(header?.label ?? '').trim(),
    instructions: String(header?.instructions ?? '').trim(),
    format: header?.format,
  }));
  const names = new Set(headers.map(header => header.name.toLowerCase()));
  if (names.size !== headers.length || [...names].some(name => reserved.has(name) || reservedPrefix.test(name)) ||
    headers.some(({ name, label, instructions, format }) =>
    !/^[!#$%&'*+.^_\x60|~0-9A-Za-z-]{1,64}$/.test(name) ||
    !label || label.length > 80 || !instructions || instructions.length > 500 ||
    !['raw', 'bearer'].includes(format))) return null;
  return { mode: 'personal_headers', headers };
}
