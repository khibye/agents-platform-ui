import { useLayoutEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { usePanelFocus } from './focus/use-panel-focus';

function keepEscape(event, panel) {
  return event.isComposing || event.keyCode === 229 ||
    event.target.closest?.('[role="menu"], [role="listbox"]') ||
    event.target.closest?.('[role="dialog"]') !== panel;
}

export function Overlay({ active, modal, stage, blocked, onClose, children }) {
  const focus = usePanelFocus(modal, stage);
  const isBlocked = () => blocked || Boolean(focus.ref.current?.querySelector('[data-mutation-pending="true"]'));
  const previous = useRef({ modal, children });
  useLayoutEffect(() => {
    if (active) previous.current = { modal, children };
  }, [active, modal, children]);
  const content = active ? { modal, children } : previous.current;

  const deleting = ['Delete', 'DeleteFolder'].includes(content.modal);
  const wide = ['DeleteFolder', 'MoveFolder', 'MoveChat'].includes(content.modal);
  const description = content.modal === 'DeleteFolder' ? 'delete-folder-description' : 'delete-conversation-description';
  return (
    <Dialog.Root open={active} onOpenChange={(value) => {
      if (!value && !isBlocked()) onClose();
    }}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          className={'sheet taskDialog ' + (deleting ? 'deleteDialog' : '')}
          data-size={wide ? 'wide' : undefined}
          inert={!active}
          aria-labelledby="panel-heading"
          aria-describedby={deleting ? description : undefined}
          onPointerDownOutside={(event) => { if (isBlocked()) event.preventDefault(); }}
          onEscapeKeyDown={(event) => {
            if (isBlocked() || keepEscape(event, focus.ref.current)) event.preventDefault();
          }}
          onKeyDownCapture={(event) => {
            if (event.key !== 'Escape' || keepEscape(event.nativeEvent, event.currentTarget)) return;
            // Autofocus can precede Radix's document Escape listener while a menu exits.
            event.preventDefault();
            event.stopPropagation();
            if (!isBlocked()) onClose();
          }}
          {...focus}
        >
          {content.children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
