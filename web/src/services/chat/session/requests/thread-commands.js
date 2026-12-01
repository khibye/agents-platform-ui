export function threadCommands(api, cache, streams) {
  return {
    submit: (...args) => streams.start(...args),
    metadata: (chat, changes) => api.metadata(chat, changes).then(cache.acceptExisting),
    remove: async (chat) => {
      await api.delete(chat);
      cache.remove(chat.id);
    },
    queue: (chat, change) => api.enqueue(chat, change).then(cache.acceptExisting),
    control: (chat, change) => api.control(chat, change).then(cache.acceptExisting),
  };
}
