import { useId } from 'react';
import { ChevronRight, Folder, MessageCircle } from 'lucide-react';
import { AgentAvatar } from '../../../../ui/icons/agent-avatar/AgentAvatar';
import { FolderIndex } from '../../../../conversation/history/folders/model/folder-index';
import { folderChoices } from '../../../../conversation/folders/paths/folder-choices';
import { useLocale } from '../../../../i18n';
import { useWorkspace } from '../../../../shell/state/context';
import { ListTitle } from '../../../../ui/titles/list/ListTitle';
import { TitleSearch } from '../../../../ui/titles/search/title-search';
import './workspace-search.css';

function ResultGroup({ title, children }) {
  const heading = useId();
  return (
    <section className="workspaceResultGroup" aria-labelledby={heading}>
      <h3 id={heading}>{title}</h3>
      {children}
    </section>
  );
}

function ResultRow({ icon: Icon, title, path, open, image }) {
  const description = useId();
  const { t } = useLocale();
  return (
    <button
      className="resumeRow workspaceResultRow"
      type="button"
      aria-label={title}
      aria-describedby={path ? description : undefined}
      onClick={open}
    >
      <AgentAvatar image={image} fallback={<Icon aria-hidden="true" />} />
      <span className="workspaceResultName">
        <ListTitle title={title} />
        {path && (
          <small id={description}>
            {t('workspace:home.searchLocation')} <bdi>{path}</bdi>
          </small>
        )}
      </span>
      <ChevronRight className="workspaceResultArrow" aria-hidden="true" />
    </button>
  );
}

function matchesFolder(folder, search, pathSearch, folders) {
  if (search.matches(folder.name)) return true;
  if (!pathSearch) return false;
  let candidate = folder;
  for (const segment of pathSearch) {
    if (!candidate || !segment.matches(candidate.name)) return false;
    candidate = folders.get(candidate.parentId);
  }
  return true;
}

export function WorkspaceSearchResults({ search, query, chats, selectChat }) {
  const { t, locale } = useLocale();
  const { route, session } = useWorkspace();
  const choices = folderChoices(session.folders, locale);
  const paths = new Map(choices.map(({ id, label }) => [id, label]));
  const folders = new Map(session.folders.map((folder) => [folder.id, folder]));
  const segments = query.split('/').map((part) => part.trim());
  const pathSearch = segments.length > 1 && segments.every(Boolean)
    ? segments.toReversed().map((part) => new TitleSearch(part, locale))
    : null;
  const matches = choices.filter(({ id }) => matchesFolder(folders.get(id), search, pathSearch, folders));

  function openFolder(id) {
    const index = new FolderIndex(session.folders, chats, locale);
    const first = index.firstChat(id);
    if (first) selectChat(first.id);
    else route.selectSearchFolder(id);
  }

  const matchingChats = chats.filter((chat) => !chat.archived && search.matches(chat.title));
  if (!matches.length && !matchingChats.length) return <p>{t('workspace:home.searchEmpty')}</p>;
  return (
    <div className="workspaceSearchResults">
      {matches.length > 0 && (
        <ResultGroup title={t('folders:section')}>
          {matches.map(({ id }) => {
            const folder = folders.get(id);
            return (
              <ResultRow
                key={id}
                icon={Folder}
                title={folder.name}
                path={paths.get(folder.parentId)}
                open={() => openFolder(id)}
              />
            );
          })}
        </ResultGroup>
      )}
      {matchingChats.length > 0 && (
        <ResultGroup title={t('chat:history.conversations')}>
          {matchingChats.map((chat) => (
            <ResultRow
              key={chat.id}
              icon={MessageCircle}
              image={session.agents.find(agent => agent.id === chat.agentId)?.image}
              title={chat.title}
              path={paths.get(chat.folderId)}
              open={() => selectChat(chat.id)}
            />
          ))}
        </ResultGroup>
      )}
    </div>
  );
}
