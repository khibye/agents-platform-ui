import { useFolderSync } from './use-folder-sync';

export function useFolderActions(api, guarded, refresh, report) {
  const sync = useFolderSync(refresh, report);

  function change(key, write) {
    return guarded(
      key,
      async () => {
        await write();
        await sync();
      },
      'folders',
    );
  }

  return {
    createFolder: (name, parentId = null) =>
      change('folder:create:' + (parentId ?? ''), () => api.folders.create(name, parentId)),
    renameFolder: (folder, name) =>
      change('folder:' + folder.id, () => api.folders.update(folder, { name })),
    moveFolder: (folder, parentId) =>
      change('folder:' + folder.id, () => api.folders.update(folder, { parent_id: parentId })),
    deleteFolder: (folder) => change('folder:' + folder.id, () => api.folders.remove(folder)),
    moveChat: (chat, folderId) =>
      change(chat.id, () => api.patchMetadata(chat, { folder_id: folderId })),
  };
}
