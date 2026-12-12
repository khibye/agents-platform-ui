import { useCallback } from 'react';
import { useFolderSync } from './use-folder-sync';

export function useFolderActions(api, cache, guarded, refresh, report) {
  const sync = useFolderSync(refresh, report);
  const previewFolderDeletion = useCallback((folder, signal) => api.folders.deletePreview(folder, signal), [api]);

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

  async function deleteFolderTree(folder, scope) {
    let removed;
    const successful = await change('folder:' + folder.id, async () => {
      removed = await api.folders.removeTree(folder, scope);
      cache.removeFolderTree(removed);
    });
    return successful ? removed : false;
  }

  return {
    createFolder: (name, parentId = null) =>
      change('folder:create:' + (parentId ?? ''), () => api.folders.create(name, parentId)),
    renameFolder: (folder, name) =>
      change('folder:' + folder.id, () => api.folders.update(folder, { name })),
    moveFolder: (folder, parentId) =>
      change('folder:' + folder.id, () => api.folders.update(folder, { parent_id: parentId })),
    deleteFolder: (folder) => change('folder:' + folder.id, () => api.folders.remove(folder)),
    previewFolderDeletion,
    deleteFolderTree,
    moveChat: (chat, folderId) =>
      change(chat.id, () => api.patchMetadata(chat, { folder_id: folderId })),
  };
}
