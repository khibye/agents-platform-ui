import { matchRoutes, useLocation, useNavigate } from 'react-router-dom';
import { useHistoryPanel } from './sidebar/use-history-panel';
import { useConversationSearch } from './controls/use-search';
import { useNavigationShortcuts } from './controls/use-shortcuts';
import { isWorkspaceDialog, usePanels } from './controls/use-panels';
import { destinations, pathFor } from './destinations';

export function useNavigation() {
  const match = matchRoutes(destinations, useLocation())?.at(-1);
  const navigate = useNavigate();
  const area = match?.route.area || 'Workspace';
  const id = match?.params.id;
  const { compact, visible: side, toggle: sidebar } = useHistoryPanel();
  const search = useConversationSearch();
  const panels = usePanels();
  const chatPage = area === 'Single agent' && Boolean(id);

  function reset() {
    panels.close();
    search.closeSearch();
    panels.editRow(null);
  }

  function nav(next, chatId = id, replace = false) {
    reset();
    navigate(pathFor(next, chatId), { replace });
    if (compact) sidebar(false);
  }

  function openSearch() {
    if (chatPage) sidebar(true);
    else if (area !== 'Workspace' && area !== 'Single agent') nav('Workspace');
    search.startSearch();
  }

  useNavigationShortcuts(openSearch, reset, isWorkspaceDialog(panels.modal));
  return {
    area,
    id,
    side,
    sidebar,
    chatPage,
    ...search,
    ...panels,
    nav,
    select: (chatId) => nav('Single agent', chatId),
    open: (kind) => (kind === 'Search' ? openSearch() : panels.show(kind)),
  };
}
