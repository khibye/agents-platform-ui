import { useEffect, useRef } from 'react';
import { matchRoutes, useLocation, useNavigate } from 'react-router-dom';
import { useHistoryPanel } from './sidebar/use-history-panel';
import { useConversationSearch } from './controls/use-search';
import { useNavigationShortcuts } from './controls/use-shortcuts';
import { isWorkspaceDialog, usePanels } from './controls/use-panels';
import { destinations, pathFor } from './destinations';
import { usePageScroll } from './scroll/use-page-scroll';
import { useChatDeparture } from './scroll/use-chat-departure';

export function useNavigation() {
  const location = useLocation();
  const match = matchRoutes(destinations, location)?.at(-1);
  const navigate = useNavigate();
  const area = match?.route.area || 'Workspace';
  const id = match?.params.id;
  const { compact, visible: side, toggle: sidebar } = useHistoryPanel();
  const search = useConversationSearch();
  const panels = usePanels();
  const historyAtWorkspace = area === 'Workspace' && new URLSearchParams(location.search).get('history') === '1';
  useEffect(() => { if (historyAtWorkspace) sidebar(true); }, [historyAtWorkspace, location.key]);
  const chatPage = area === 'Single agent' && Boolean(id);
  const pageScrollRef = useRef(null);
  const rememberPageScroll = usePageScroll(location.key, !chatPage, pageScrollRef);
  const beforeNavigation = useChatDeparture(location.key);

  function reset() {
    panels.close();
    search.closeSearch();
    panels.editRow(null);
  }

  function nav(next, chatId = id, replace = false, state = null) {
    beforeNavigation(chatPage && !(next === 'Single agent' && chatId), () => {
      rememberPageScroll();
      reset();
      navigate(pathFor(next, chatId), {
        replace,
        state,
      });
      if (state?.historyTarget || compact) sidebar(Boolean(state?.historyTarget));
    });
  }

  function openSearch() {
    if (chatPage || historyAtWorkspace) sidebar(true);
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
    pageScrollRef,
    historyAtWorkspace,
    historyTarget: location.state?.historyTarget,
    chatEntry: location.state?.chatEntry,
    openHistory: (query) => {
      nav('Single agent', null);
      sidebar(true);
      if (query) { search.startSearch(); search.filter(query); }
    },
    ...search,
    ...panels,
    nav,
    select: (chatId) => nav('Single agent', chatId),
    selectRecentChat: (chatId) => nav('Single agent', chatId, false, { chatEntry: 'recent' }),
    selectHistoryChat: (chatId) =>
      nav('Single agent', chatId, chatPage && id === chatId, { historyTarget: { kind: 'chat', id: chatId } }),
    selectSearchFolder: (folderId) =>
      nav('Single agent', chatPage ? id : null, chatPage || historyAtWorkspace, {
        historyTarget: { kind: 'folder', id: folderId },
      }),
    open: (kind) => {
      if (kind === 'Search') return openSearch();
      panels.show(kind);
    },
  };
}
