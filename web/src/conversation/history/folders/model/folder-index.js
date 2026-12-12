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
    this.locale = locale;
    this.byId = new Map(folders.map((folder) => [folder.id, folder]));
    const collator = new Intl.Collator(locale, {
      numeric: true,
      sensitivity: "base",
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

  hasContents(id) {
    return this.children(id).length > 0 || this.conversations(id).length > 0;
  }

  firstChat(id) {
    const pending = [id];
    const visited = new Set();
    while (pending.length) {
      const folder = pending.pop();
      if (visited.has(folder) || !this.byId.has(folder)) continue;
      visited.add(folder);
      const [chat] = this.conversations(folder);
      if (chat) return chat;
      for (const child of [...this.children(folder)].reverse()) pending.push(child.id);
    }
  }

  search(search) {
    const included = new Set();
    const full = new Set();
    const descend = (id) => {
      if (full.has(id)) return;
      full.add(id);
      for (const child of this.children(id)) descend(child.id);
    };
    for (const folder of this.byId.values()) {
      if (search.matches(folder.name)) descend(folder.id);
    }
    for (const id of full) {
      for (const ancestor of this.ancestors(id)) included.add(ancestor);
    }
    const chats = [...this.rows.entries()].flatMap(([parentId, rows]) =>
      rows.filter((chat) => full.has(parentId) || search.matches(chat.title)),
    );
    for (const chat of chats) {
      for (const ancestor of this.ancestors(chat.folderId))
        included.add(ancestor);
    }
    return {
      index: new FolderIndex(
        [...this.byId.values()].filter((folder) => included.has(folder.id)),
        chats,
        this.locale,
      ),
      expanded: included,
    };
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
