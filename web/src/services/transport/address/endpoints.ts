const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
export const isLoopbackHost = (hostname: string) => loopback.has(hostname);
export function serviceAddress(configured: string | undefined, port: number, site: string): string {
  const origin = new URL(site);
  if (!configured && !isLoopbackHost(origin.hostname))
    throw new Error('The application service address must be configured.');
  const url = new URL(configured || 'http://localhost:' + port, origin);
  const local = isLoopbackHost(url.hostname) && isLoopbackHost(origin.hostname);
  if (
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error('Invalid application service address.');
  return url.href.replace(/\/$/, '');
}
export function completionAddress(
  endpoint: string,
  core: string,
  extraOrigins: string[],
  site: string,
): string {
  if (!endpoint) throw new Error('This agent is unavailable.');
  const url = new URL(serviceAddress(endpoint, 8000, site));
  if (![new URL(core).origin, ...extraOrigins].includes(url.origin))
    throw new Error('This agent endpoint is not trusted by this workspace.');
  return url.href;
}
