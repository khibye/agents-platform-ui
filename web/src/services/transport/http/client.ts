import { withDeadline } from '../time/deadline';
import { AuthorizedFetch } from './authorized-fetch';
import { identity } from '../../../identity/client';

export class ServiceError extends Error {
  readonly status: number;
  constructor(status: number, detail?: string) {
    super(
      detail ||
        {
          401: 'Your sign-in has expired.',
          403: 'Access was denied.',
          404: 'The item is no longer available.',
          409: 'This conversation changed. Review its latest state.',
        }[status] ||
        'The service could not complete this request.',
    );
    this.status = status;
  }
}
export class HttpClient {
  private readonly base: string;
  private readonly transport = new AuthorizedFetch(identity);
  constructor(base: string) {
    this.base = base;
  }
  private async request(
    path: string,
    method = 'GET',
    data?: unknown,
    signal?: AbortSignal,
    stream = false,
    etag?: string,
  ): Promise<Response> {
    const headers = new Headers({ Accept: stream ? 'text/event-stream' : 'application/json' });
    if (etag) headers.set('If-None-Match', etag);
    if (data !== undefined) headers.set('Content-Type', 'application/json');
    const response = await this.transport.send(this.base + path, {
      method,
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
      signal,
      cache: 'no-store',
      redirect: 'error',
    });
    if (!response.ok && !(etag && response.status === 304)) {
      const error = await response.json().catch(() => null);
      throw new ServiceError(
        response.status,
        typeof error?.detail === 'string' ? error.detail : undefined,
      );
    }
    return response;
  }
  async conditionalJson(path: string, tag?: string, signal?: AbortSignal) {
    return withDeadline(async (active) => {
      const response = await this.request(path, 'GET', undefined, active, false, tag);
      if (response.status === 304) return null;
      return { data: await response.json(), tag: response.headers.get('ETag') || undefined };
    }, signal);
  }
  stream(path: string, method: string, data: unknown, signal: AbortSignal) {
    return withDeadline(
      (active) => this.request(path, method, data, active, true),
      signal,
      undefined,
      true,
    );
  }
  json(path: string, method = 'GET', data?: unknown, signal?: AbortSignal): Promise<unknown> {
    return withDeadline(async (active) => {
      const response = await this.request(path, method, data, active);
      return response.status === 204 ? undefined : response.json();
    }, signal);
  }
}
