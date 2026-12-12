import { useId, useRef, useState } from 'react';
import { ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { AgentEditor } from './editor/AgentEditor';
import { AgentAvatar } from '../../../../ui/icons/agent-avatar/AgentAvatar';
import { useExitValue } from '../../../../ui/motion/use-exit-value';
import { useLocale } from '../../../../i18n';
import '../presentation/agent-editor.css';

function DeleteAgent({ agent, remove, fallback, t }) {
  const cancel = useRef(null);
  const deleted = useRef(false);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function removeAgent() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      if (await remove(agent.id)) {
        deleted.current = true;
        setConfirm(false);
        requestAnimationFrame(() => fallback.current?.focus());
      } else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open={confirm} onOpenChange={value => {
      if (pending.current) return;
      setFailed(false);
      setConfirm(value);
    }}>
      <Dialog.Trigger className="taskButton" data-tone="quiet" aria-label={t('deleteNamed', { name: agent.name })}>
        <Trash2 aria-hidden="true" />{t('delete')}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content className="sheet taskDialog deleteDialog" data-size="wide"
          onOpenAutoFocus={event => { event.preventDefault(); cancel.current?.focus(); }}
          onCloseAutoFocus={event => {
            if (!deleted.current) return;
            event.preventDefault();
            fallback.current?.focus();
          }}>
          <div className="panelTitle"><Dialog.Title>{t('delete')}</Dialog.Title></div>
          <p className="deleteTarget"><bdi>{agent.name}</bdi></p>
          <Dialog.Description className="deleteNote">{t('deleteDescription')}</Dialog.Description>
          {failed && <p className="deleteNote" role="alert">{t('deleteFailed')}</p>}
          <div className="confirmButtons">
            <Dialog.Close ref={cancel} className="taskButton" data-tone="quiet" disabled={busy}>{t('cancel')}</Dialog.Close>
            <button className="taskButton" data-tone="danger" disabled={busy} onClick={removeAgent}>{t('delete')}</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AgentManagement({ account, preview, children }) {
  const { t: translate } = useLocale();
  const t = (key, options) => translate(`workspace:agentBuilder.${key}`, options);
  const [editor, setEditor] = useState(null);
  const surface = useRef(null);
  const region = useId();
  const titleId = useId();
  const visible = useExitValue(editor, surface);
  const create = useRef(null);
  const opener = useRef(null);
  const revision = useRef(0);

  function open(agent, event) {
    opener.current = event.currentTarget;
    revision.current += 1;
    const touch = event.detail > 0
      && (event.nativeEvent.pointerType === 'touch' || window.matchMedia('(pointer: coarse)').matches);
    setEditor({ agent, revision: revision.current, focusName: !touch });
  }

  function close(expectedRevision) {
    if (expectedRevision != null && expectedRevision !== revision.current) return;
    const reveal = surface.current;
    if (reveal) {
      const height = reveal.getBoundingClientRect().height;
      // Give taller forms enough time for both the fold and the viewport's scroll adjustment.
      const duration = Math.min(640, Math.max(340, 240 + height * 0.4));
      reveal.style.setProperty('--agent-editor-close-duration', `${duration}ms`);
    }
    setEditor(null);
    (opener.current?.isConnected ? opener.current : create.current)?.focus({ preventScroll: true });
  }

  const currentAgent = visible?.agent;
  return (
    <>
      <header className="connectionsHeading">
        <h1>{translate('workspace:destinations.Connections')}</h1>
      </header>
      <section className="agentEditorSection" aria-labelledby={titleId}>
        <h2 className="agentEditorHeading">
          <button ref={create} type="button" className="agentEditorToggle"
            aria-expanded={Boolean(editor)} aria-controls={region}
            onClick={event => editor ? close() : open(null, event)}>
            <span id={titleId}>{t(currentAgent ? 'edit' : 'create')}</span>
            <span className="agentEditorToggleIcons" aria-hidden="true">
              <ChevronDown /><X />
            </span>
          </button>
        </h2>
        <div className="agentReveal" id={region} ref={surface} data-open={Boolean(editor)} inert={!editor}>
          <div className="agentRevealClip">
            {visible && <AgentEditor key={visible.revision} agent={currentAgent} titleId={titleId}
              save={preview.save} close={() => close(visible.revision)} focusName={visible.focusName}
              owner={!currentAgent || currentAgent.creator === account.subject}
              creatorUpn={!currentAgent || currentAgent.creator === account.subject ? account.upn : currentAgent.creatorUpn}
              t={t} />}
          </div>
        </div>
      </section>
      {(preview.rows.length > 0 || children.length > 0) && (
        <ul className="connectionList" role="list">
          {preview.rows.map(agent => (
            <li className="connectionRow managedAgent" key={agent.id}>
              <span className="glyph"><AgentAvatar image={agent.image} /></span>
              <div className="connectionIdentity">
                <strong><bdi>{agent.name}</bdi></strong>
                <small><bdi dir="ltr">{agent.endpoint}</bdi> · {t(agent.authentication?.mode === 'personal_headers'
                  ? 'personalHeaders' : agent.authentication ? 'organizationalSso' : 'preview')}</small>
              </div>
              <div className="agentActions">
                <button className="taskButton" data-tone="quiet" aria-label={t('editNamed', { name: agent.name })}
                  aria-expanded={editor?.agent?.id === agent.id} aria-controls={region}
                  onClick={event => editor?.agent?.id === agent.id ? close() : open(agent, event)}><Pencil aria-hidden="true" />{t('edit')}</button>
                <DeleteAgent agent={agent} remove={preview.remove} fallback={create} t={t} />
              </div>
            </li>
          ))}
          {children}
        </ul>
      )}
      {preview.storageUnavailable && <p className="connectionEmpty" role="status">{t('storageUnavailable')}</p>}
      {preview.registryUnavailable && <p className="connectionEmpty" role="status">{t('registryUnavailable')}</p>}
    </>
  );
}
