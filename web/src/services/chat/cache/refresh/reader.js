/** The folder catalog and thread summaries come from the same service snapshot. */
export class IndexReader {
  #request = 0;

  constructor(api, cache) {
    this.api = api;
    this.cache = cache;
  }

  async load(signal) {
    const request = ++this.#request;
    const version = this.cache.version;
    const baseline = this.cache.read();
    const index = await this.api.index(this.cache.tag, signal);
    if (signal?.aborted || request !== this.#request) return;
    this.cache.index(version, index, baseline);
  }
}
