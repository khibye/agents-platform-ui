import { useWorkspace } from '../../../../shell/state/context';
import { useLocale } from '../../../../i18n';
import { folderChoices } from '../../../../conversation/folders/paths/folder-choices';

export function useFolderMatches(search) {
  const { locale } = useLocale();
  const { session } = useWorkspace();
  return search.active ? folderChoices(session.folders, locale).filter(folder => search.matches(folder.label)) : [];
}
