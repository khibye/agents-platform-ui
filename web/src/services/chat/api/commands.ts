/** Reuse the operation identity after a transport failure with an unknown outcome. */
export class CommandIds {
  private pending = new Map<string, string>();
  async execute<T>(scope: string, payload: object, send: (id: string) => Promise<T>): Promise<T> {
    const key = JSON.stringify([scope, payload]);
    const id = this.pending.get(key) || crypto.randomUUID();
    this.pending.set(key, id);
    try {
      const result = await send(id);
      this.pending.delete(key);
      return result;
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'status' in error &&
        typeof error.status === 'number' &&
        error.status < 500
      )
        this.pending.delete(key);
      throw error;
    }
  }
}
