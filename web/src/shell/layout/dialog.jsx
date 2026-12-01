import { isWorkspaceDialog } from '../routing/controls/use-panels';
import { Overlay } from '../../conversation/dialogs/overlay';
import { Panel } from '../../conversation/dialogs/panels';
import { useWorkspace } from '../state/context';
export function DialogPanel() {
  const {
    route,
    appearance: { t, he },
    session,
    chats,
    account,
    signOut,
  } = useWorkspace();
  return (
    <Panel
      kind={route.modal}
      t={t}
      he={he}
      open={route.open}
      close={route.close}
      nav={route.nav}
      start={chats.start}
      agents={session.agents}
      target={chats.chats.find((c) => c.id === route.target)}
      remove={chats.remove}
      chats={chats.chats}
      restore={chats.restore}
      account={account}
      signOut={signOut}
    />
  );
}
export function WorkspaceDialog() {
  const { route } = useWorkspace();
  const active = isWorkspaceDialog(route.modal);
  return (
    <Overlay active={active} modal={route.modal} onClose={route.close}>
      <DialogPanel />
    </Overlay>
  );
}
