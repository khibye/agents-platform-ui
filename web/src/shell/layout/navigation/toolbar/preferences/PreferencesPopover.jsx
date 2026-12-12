import { useLayoutEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Settings2, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLocale } from '../../../../../i18n';
import { DesktopNotificationSetting } from '../../../../../workspace/screens/notifications/DesktopNotificationSetting';
import { useWorkspace } from '../../../../state/context';
import './preferences-popover.css';

function preventAutoFocus(event) {
  event.preventDefault();
}

function AccountSetting({ account, signOut, t }) {
  return (
    <div className="platformRow preferencesAccount">
      <span className="glyph"><ShieldCheck aria-hidden="true" /></span>
      <div>
        <strong>{t('workspace:status.signIn')}</strong>
        <small><bdi>{account.upn}</bdi></small>
      </div>
      <button className="signOutAction" type="button" onClick={signOut}>{t('common:account.signOut')}</button>
    </div>
  );
}

export function PreferencesPopover() {
  const { t, dir } = useLocale();
  const { account, signOut, session } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const trigger = useRef(null);
  const title = useRef(null);
  const [openedAt, setOpenedAt] = useState(null);
  const requested = location.state?.openPreferences === true;
  const open = session.ready && (requested || openedAt === location.key);
  const label = t('common:navigation.preferences');

  if (openedAt !== null && openedAt !== location.key) setOpenedAt(null);

  useLayoutEffect(() => {
    if (open) title.current?.focus({ preventScroll: true });
  }, [open]);

  function change(next) {
    setOpenedAt(next ? location.key : null);
    if (!next && requested) {
      navigate(location.pathname, { replace: true });
    }
  }

  function dismissWithEscape(event) {
    event.preventDefault();
    trigger.current?.focus({ preventScroll: true });
    change(false);
  }

  function focusOnMount(event) {
    event.preventDefault();
    title.current?.focus({ preventScroll: true });
  }

  return (
    <Dialog.Root open={open} onOpenChange={change} modal={false}>
      <Dialog.Trigger ref={trigger} className="ico preferencesTrigger" aria-label={label} data-hint={!open ? label : undefined}>
        <Settings2 aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Content
        className="preferencesPanel"
        dir={dir}
        aria-describedby={undefined}
        inert={!open}
        onOpenAutoFocus={focusOnMount}
        onCloseAutoFocus={preventAutoFocus}
        onEscapeKeyDown={dismissWithEscape}
      >
        <Dialog.Title ref={title} className="preferencesTitle" tabIndex={-1}>{label}</Dialog.Title>
        <AccountSetting account={account} signOut={signOut} t={t} />
        <DesktopNotificationSetting />
      </Dialog.Content>
    </Dialog.Root>
  );
}
