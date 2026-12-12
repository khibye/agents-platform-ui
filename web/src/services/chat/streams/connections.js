import { streamEvent } from "./event.ts";
export class RunConnections {
  #active = new Map();
  #runIds = new WeakMap();
  #requests = new Map();
  constructor(api, cache, onFailure) {
    this.api = api;
    this.cache = cache;
    this.onFailure = onFailure;
  }
  close() {
    for (const controller of this.#active.values()) controller.abort();
    this.#active.clear();
  }
  detach(id) {
    this.#active.get(id)?.abort();
    this.#active.delete(id);
  }
  reconcile = () => {
    for (const row of this.cache.read()) {
      if (!row.loaded || row.state !== "running") continue;
      this.detach(row.id);
      this.cache.invalidate(row.id);
    }
  };
  async #consume(id, stream, controller) {
    try {
      for await (const value of stream) {
        if (controller.signal.aborted) break;
        this.cache.apply(streamEvent(value));
      }
      if (!controller.signal.aborted) {
        const snapshot = await this.api.get(id, controller.signal);
        if (this.#active.get(id) === controller) this.#active.delete(id);
        if (
          this.cache.acceptExisting(snapshot) &&
          snapshot.state === "running" &&
          snapshot.runId !== this.#runIds.get(controller)
        )
          void this.watch(snapshot);
      }
    } catch (error) {
      if (!controller.signal.aborted) this.onFailure(id, error);
    } finally {
      if (this.#active.get(id) === controller) this.#active.delete(id);
      if (!controller.signal.aborted) this.cache.notify();
    }
  }
  watching(id, runId) {
    const active = this.#active.get(id);
    return (
      !!active &&
      (!this.#runIds.has(active) || this.#runIds.get(active) === runId)
    );
  }
  async watch(chat) {
    if (this.watching(chat.id, chat.runId)) return;
    this.detach(chat.id);
    const controller = new AbortController();
    this.#runIds.set(controller, chat.runId);
    this.#active.set(chat.id, controller);
    try {
      const events = await this.api.watch(chat, controller.signal);
      await this.#consume(chat.id, events, controller);
    } catch (error) {
      if (this.#active.get(chat.id) === controller)
        this.#active.delete(chat.id);
      if (!controller.signal.aborted) this.onFailure(chat.id, error);
    }
  }
  async start(thread, agent, text, locale) {
    const fingerprint = JSON.stringify([thread, agent.id, text, locale]);
    const key = this.#requests.get(fingerprint) || crypto.randomUUID();
    this.#requests.set(fingerprint, key);
    this.#active.get(thread)?.abort();
    const controller = new AbortController();
    this.#active.set(thread, controller);
    try {
      const events = await this.api.start(
        thread,
        agent,
        text,
        locale,
        key,
        controller.signal,
      );
      const chat = await this.api.get(thread, controller.signal);
      this.#runIds.set(controller, chat.runId);
      this.cache.accept(chat);
      this.#requests.delete(fingerprint);
      void this.#consume(thread, events, controller);
      return chat;
    } catch (error) {
      controller.abort();
      if (this.#active.get(thread) === controller) this.#active.delete(thread);
      throw error;
    }
  }
}
