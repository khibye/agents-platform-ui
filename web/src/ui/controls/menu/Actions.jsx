import { useRef } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { MenuItem } from './MenuItem';

function MenuTrigger({ label, hint, composer, trigger }) {
  return (
    <Dropdown.Trigger
      ref={trigger}
      className={composer ? 'ico' : 'ico conversationMenu'}
      aria-label={label}
      data-hint={hint}
    >
      {composer ? <Plus /> : <MoreHorizontal />}
    </Dropdown.Trigger>
  );
}

export function Actions({ label, items, composer = false, historyRow = false }) {
  const { dir, t } = useLocale();
  const selected = useRef(false);
  const trigger = useRef(null);
  function choose(item) {
    selected.current = true;
    if (item.opensDialog || item.restoreFocus) trigger.current?.focus({ preventScroll: true });
    item.action?.();
  }
  function restoreFocus(event) {
    if (selected.current) event.preventDefault();
    selected.current = false;
  }
  return (
    <Dropdown.Root modal={false} dir={dir}>
      <MenuTrigger label={label} hint={composer ? label : t('common:actions.more')} composer={composer} trigger={trigger} />
      <Dropdown.Portal>
        <Dropdown.Content
          className="actionList"
          align={historyRow ? 'center' : 'end'}
          sideOffset={5}
          collisionPadding={16}
          onCloseAutoFocus={restoreFocus}
        >
          {items.map((item) => (
            <MenuItem key={item.id} item={item} onSelect={choose} />
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
