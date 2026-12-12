import { FolderIndex } from '../../../history/folders/model/folder-index.js';
import { folderChoices } from '../../paths/folder-choices.js';

const normalize = (value, locale) =>
  value
    .trim()
    .replace(/\s*\/\s*/g, '/')
    .toLocaleLowerCase(locale);
export function destinationView(folders, locale, query, current) {
  const index = new FolderIndex(folders, [], locale);
  const choices = folderChoices(folders, locale);
  const term = normalize(query, locale);
  const matches = term
    ? choices.filter(({ label }) => normalize(label, locale).includes(term))
    : choices;
  const included = new Set(matches.flatMap(({ id }) => index.ancestors(id)));
  return {
    index: term
      ? new FolderIndex(
          folders.filter(({ id }) => included.has(id)),
          [],
          locale,
        )
      : index,
    expanded: term ? included : new Set(index.ancestors(current)),
    paths: new Map(choices.map(({ id, label }) => [id, label])),
  };
}
