function grouped(items, parent) {
  const groups = new Map();
  for (const item of items) {
    const key = parent(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

export class FolderIndex {
  constructor(folders, chats, locale) {
    this.byId = new Map(folders.map((folder) => [folder.id, folder]));
    const collator = new Intl.Collator(locale, {
      numeric: true,
      sensitivity: 'base',
    });
    const sorted = [...folders].sort((a, b) =>
      collator.compare(a.name, b.name),
    );
    this.branches = grouped(sorted, (folder) => folder.parentId ?? null);
    this.rows = grouped(
      chats.filter((chat) => !chat.archived),
      (chat) => (this.byId.has(chat.folderId) ? chat.folderId : null),
    );
  }

  children(parentId) {
    return this.branches.get(parentId) ?? [];
  }

  conversations(parentId) {
    return this.rows.get(parentId) ?? [];
  }

  ancestors(id) {
    const path = new Set();
    while (this.byId.has(id) && !path.has(id)) {
      path.add(id);
      id = this.byId.get(id).parentId;
    }
    return [...path];
  }
}
