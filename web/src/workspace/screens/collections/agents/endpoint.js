import { isLoopbackHost } from '../../../../services/transport/address/endpoints';

export function parseEndpoint(value) {
  try {
    const url = new URL(value.trim());
    const localMock = url.protocol === 'http:' && isLoopbackHost(url.hostname);
    if ((url.protocol === 'https:' || localMock) && !url.username && !url.password && !/[?#]/.test(url.href))
      return url.href;
  } catch {
    return null;
  }
  return null;
}
