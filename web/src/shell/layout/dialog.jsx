import { isWorkspaceDialog } from '../routing/controls/use-panels';
import { Overlay } from '../../conversation/dialogs/overlay';
import { Panel } from '../../conversation/dialogs/panels';
import { useWorkspace } from '../state/context';
function DialogPanel({ kind, stage, chooserBack, target, busy } = {}) {
  const {
    route,
    appearance: { t, he },
    session,
    chats,
    previewAgents,
  } = useWorkspace();
  return (
    <Panel
      kind={kind ?? route.modal}
      stage={stage}
      chooserBack={chooserBack}
      busy={busy}
      operation={chats.operation}
      t={t}
      he={he}
      open={route.open}
      close={() => { if (!busy) route.close(); }}
      nav={route.nav}
      start={chats.start}
      agents={session.agents}
      refreshConnections={session.refreshConnections}
      previewConnections={previewAgents.rows}
      target={target}
      remove={chats.remove}
      chats={chats.chats}
      restore={chats.restore}
    />
  );
}
export function WorkspaceDialog() {
  const { route, chats } = useWorkspace();
  const active = isWorkspaceDialog(route.modal);
  const busy = route.modal === 'Delete' && chats.operation?.action === 'delete';
  const target = chats.chats.find((chat) => chat.id === route.target);
  return (
    <Overlay active={active} modal={route.modal} stage={route.stage} blocked={busy} onClose={route.close}>
      <DialogPanel kind={route.modal} stage={route.stage} chooserBack={route.chooserBack} target={target} busy={busy} />
    </Overlay>
  );
}
