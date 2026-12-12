function permitted(index, sourceId, parentId) {
  if (!index.has(sourceId)) return false;
  const visited = new Set([sourceId]);
  let id = parentId;
  while (id != null) {
    if (visited.has(id) || !index.has(id)) return false;
    visited.add(id);
    id = index.get(id).parentId;
  }
  return true;
}

function byId(folders) {
  return new Map(folders.map((folder) => [folder.id, folder]));
}

export function allowedFolderParent(folders, sourceId, parentId) {
  return permitted(byId(folders), sourceId, parentId);
}

export function parentChoices(folders, sourceId) {
  const index = byId(folders);
  return folders.filter((item) => permitted(index, sourceId, item.id));
}

export function folderMoveTarget(folders, sourceId, parentId) {
  if (!allowedFolderParent(folders, sourceId, parentId)) return null;
  const source = folders.find((folder) => folder.id === sourceId);
  return (source.parentId ?? null) === parentId ? null : source;
}
