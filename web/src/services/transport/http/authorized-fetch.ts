interface SessionCredential {
  accessToken(): Promise<string>;
  renewRejectedToken(token: string): Promise<string>;
  reauthenticate(): Promise<never>;
}
export class AuthorizedFetch {
  private identity: SessionCredential;
  private fetcher: typeof fetch;
  constructor(
    identity: SessionCredential,
    fetcher: typeof fetch = globalThis.fetch.bind(globalThis),
  ) {
    this.identity = identity;
    this.fetcher = fetcher;
  }
  async send(url: string, options: RequestInit) {
    const initial = await this.identity.accessToken();
    const call = (token: string) => {
      options.signal?.throwIfAborted();
      const headers = new Headers(options.headers);
      headers.set('Authorization', 'Bearer ' + token);
      return this.fetcher(url, { ...options, headers, redirect: 'error' });
    };
    const response = await call(initial);
    if (response.status !== 401) return response;
    await response.body?.cancel();
    options.signal?.throwIfAborted();
    const refreshed = await this.identity.renewRejectedToken(initial);
    const retry = await call(refreshed);
    if (retry.status !== 401) return retry;
    await retry.body?.cancel();
    return this.identity.reauthenticate();
  }
}
