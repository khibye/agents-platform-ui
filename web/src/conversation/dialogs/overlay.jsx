import { usePanelFocus } from './focus/use-panel-focus';
import * as Dialog from '@radix-ui/react-dialog';
export function Overlay({ active, modal, onClose, children }) {
  const focus = usePanelFocus(modal);
  return (
    <Dialog.Root
      open={active}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          className={'sheet taskDialog ' + (modal === 'Delete' ? 'deleteDialog' : '')}
          aria-labelledby="panel-heading"
          aria-describedby={modal === 'Delete' ? 'delete-conversation-description' : undefined}
          {...focus}
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
