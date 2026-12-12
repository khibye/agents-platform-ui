import { Folder, ArrowUpRight } from 'lucide-react';
import { useWorkspace } from '../../../../shell/state/context';
import { useLocale } from '../../../../i18n';
import { FolderIndex } from '../../../../conversation/history/folders/model/folder-index';
import { ListTitle } from '../../../../ui/titles/list/ListTitle';

export function FolderMatches({ folders, chats }) {
  const { route, session } = useWorkspace();
  const { locale } = useLocale();
  if (!folders.length) return null;
  const index = new FolderIndex(session.folders, chats, locale);
  function activate(id) {
    const first = index.firstChat(id);
    if (first) route.selectSearchChat(first.id);
    else route.selectSearchFolder(id);
  }
  return folders.map(folder => (
    <button className="resumeRow" key={folder.id} onClick={() => activate(folder.id)}>
      <Folder aria-hidden="true" /><ListTitle title={folder.label} /><ArrowUpRight aria-hidden="true" />
    </button>
  ));
}
