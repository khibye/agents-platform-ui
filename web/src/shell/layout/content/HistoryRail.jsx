import { Sidebar } from '../../../conversation/history/sidebar';
import { useWorkspace } from '../../state/context';

export function HistoryPanel({ collapsible = false }) {
  const {
    route,
    appearance: { t },
    chats,
    account,
  } = useWorkspace();
  return (
    <Sidebar
      t={t}
      chats={chats.chats}
      selected={route.id}
      select={route.select}
      account={account}
      open={route.open}
      collapse={collapsible ? () => route.sidebar(false) : undefined}
      searching={route.searching}
      query={route.query}
      filter={route.filter}
      closeSearch={route.closeSearch}
      rename={chats.rename}
      options={chats.options}
      rowEdit={route.rowEdit}
      editRow={route.editRow}
    />
  );
}

export function HistoryRail() {
  const { route } = useWorkspace();
  return route.side && route.chatPage ? <HistoryPanel collapsible /> : null;
}
