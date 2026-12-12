export function threadCommands(api, cache, streams) {
  return {
    loadMessages: async (chat, query, signal, beforeAccept) => {
      const page = await api.history.read(chat.id, query, signal);
      return cache.acceptPage(chat.id, page, query, beforeAccept);
    },
    submit: (...args) => streams.start(...args),
    metadata: (chat, changes) =>
      api.metadata(chat, changes).then(cache.acceptExisting),
    remove: async (chat) => {
      await api.delete(chat);
      cache.remove(chat.id);
    },
    queue: (chat, change) =>
      api.enqueue(chat, change).then(cache.acceptExisting),
    control: (chat, change) =>
      api.control(chat, change).then(cache.acceptExisting),
    editMessage: async (chat, messageId, text, locale) => {
      const next = await api.editMessage(chat, messageId, text, locale);
      if (!cache.acceptExisting(next)) return;
      streams.detach(chat.id);
      if (next.state === "running") void streams.watch(next);
    },
  };
}
