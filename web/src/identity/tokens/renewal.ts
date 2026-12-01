type Credential = { access_token: string; expires_in?: number };
type Read = () => Promise<Credential | null>;

export class TokenRenewal {
  private pending?: Promise<string>;
  private readonly read: Read;
  private readonly refresh: () => Promise<string>;
  constructor(read: Read, refresh: () => Promise<string>) {
    this.read = read;
    this.refresh = refresh;
  }
  private renew() {
    this.pending ??= this.refresh().finally(() => {
      this.pending = undefined;
    });
    return this.pending;
  }
  async access() {
    const user = await this.read();
    return user && (user.expires_in ?? 0) > 60 ? user.access_token : this.renew();
  }
  async rejected(stale: string) {
    const user = await this.read();
    return user && user.access_token !== stale && (user.expires_in ?? 0) > 60
      ? user.access_token
      : this.renew();
  }
}
