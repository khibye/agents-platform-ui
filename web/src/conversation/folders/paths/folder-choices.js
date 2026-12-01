import { FolderIndex } from '../../history/folders/model/folder-index.js';

/** List each parent before its children so identically named folders remain distinguishable. */
export function folderChoices(folders, locale) {
  const tree = new FolderIndex(folders, [], locale);
  const choices = [];
  const pending = [{ parent: null, prefix: '' }];
  while (pending.length) {
    const { parent, prefix } = pending.pop();
    if (parent !== null) choices.push({ id: parent, label: prefix });
    const siblings = tree.children(parent);
    for (const folder of siblings.toReversed()) {
      const label = prefix ? [prefix, folder.name].join(' / ') : folder.name;
      pending.push({ parent: folder.id, prefix: label });
    }
  }
  return choices;
}
