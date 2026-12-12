import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Wrench } from 'lucide-react';
import { AgentDisclosure } from '../disclosure/AgentDisclosure';
import { ToolPolicies } from '../policies/ToolPolicies';
import { useExitValue } from '../../../../../ui/motion/use-exit-value';

const statusKeys = {
  ready: 'emptyTools',
  unsupported: 'unavailable',
  credentials_required: 'credentialsRequired',
  gateway_registration_required: 'gatewayToolsRequired',
};

function CredentialCheck({ authentication, discovery, open, panel, t }) {
  const [values, setValues] = useState({});
  const fields = useRef(null);
  const busy = discovery.status === 'loading';
  const valid = authentication.headers.every(({ name }) => values[name]?.trim());

  useLayoutEffect(() => {
    if (open) fields.current?.querySelector('input')?.focus({ preventScroll: true });
    else setValues({});
  }, [open]);

  function runTest() {
    if (!valid || busy) return;
    discovery.test(Object.fromEntries(authentication.headers.map(({ name }) => [name, values[name].trim()])));
    setValues({});
  }

  return (
    <div className="agentReveal" id={panel} data-open={open} inert={!open} aria-hidden={!open || undefined}>
      <div className="agentRevealClip">
        <div className="agentAuthTestFields">
          <p>{t('testCredentialsHelp')}</p>
          <div className="agentAuthTestInputs" ref={fields}>
            {authentication.headers.map(({ name, label }) => (
              <label className="agentField" key={name}>
                <span>{label}</span>
                <input type="password" autoComplete="off" spellCheck={false} dir="ltr" maxLength={8192}
                  value={values[name] ?? ''} onChange={event => setValues(current => ({ ...current, [name]: event.target.value }))} />
              </label>
            ))}
            <div className="agentAuthTestActions">
              <button type="button" className="taskButton" data-tone="outline" disabled={!valid || busy}
                onClick={runTest}>{t('testConnection')}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgentTools({ catalog, discovery, address, personal, credentialAuth, onCredentialSetup, change, t }) {
  const statusPanel = useRef(null);
  const toolPanel = useRef(null);
  const summaryPanel = useRef(null);
  const trigger = useRef(null);
  const checkAction = useRef(null);
  const checkPanel = useId();
  const [expanded, setExpanded] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const status = catalog ? null : address ? statusKeys[discovery.status] ?? discovery.status : 'toolEndpointHint';
  const lastStatus = useExitValue(status, statusPanel);
  const lastCatalog = useExitValue(catalog, toolPanel);
  const showCredentialCheck = credentialAuth && ['credentialsRequired', 'loading', 'failed'].includes(lastStatus);
  const needsCredentials = personal && ['credentialsRequired', 'failed', 'loading'].includes(status);
  const summaryVisible = useExitValue(needsCredentials ? true : null, summaryPanel);
  const checkKey = JSON.stringify([address, credentialAuth]);

  useLayoutEffect(() => setCheckOpen(false), [checkKey]);

  useLayoutEffect(() => {
    if (discovery.status !== 'ready' || !discovery.checked) return;
    setCheckOpen(false);
    const focused = document.activeElement;
    if (focused === document.body || statusPanel.current?.contains(focused)) {
      trigger.current?.focus({ preventScroll: true });
    }
  }, [discovery.status, discovery.checked]);

  function toggleCheck() {
    if (!credentialAuth) {
      onCredentialSetup();
    } else if (checkOpen) {
      setCheckOpen(false);
      checkAction.current?.focus({ preventScroll: true });
    } else {
      setExpanded(true);
      setCheckOpen(true);
    }
  }

  const summary = (
    <div className="agentReveal" ref={summaryPanel} data-open={needsCredentials}
      inert={!needsCredentials} aria-hidden={!needsCredentials || undefined}>
      <div className="agentRevealClip">
        {summaryVisible && (
          <div className="agentCredentialSummary">
            <p>{t('credentialsRequired')}</p>
            <button ref={checkAction} type="button" className="agentDisclosureAction"
              aria-expanded={credentialAuth ? checkOpen : undefined} aria-controls={credentialAuth ? checkPanel : undefined}
              disabled={discovery.status === 'loading'} onClick={toggleCheck}>
              {t(credentialAuth ? checkOpen ? 'cancelCredentialTest' : 'testCredentials' : 'openAuthentication')}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AgentDisclosure icon={Wrench} title={t('tools')} label={t('tools')} triggerRef={trigger}
      summary={summary} expanded={expanded} onExpandedChange={open => {
        setExpanded(open);
        if (!open) setCheckOpen(false);
      }}
      detail={catalog ? t('toolCount', { count: catalog.tools.length }) : ''}>
      <div className="agentSettingsBody">
        <div className="agentReveal agentToolStatus" ref={statusPanel} data-open={Boolean(status)} inert={!status} aria-hidden={!status || undefined}>
          <div className="agentRevealClip">
            {lastStatus && lastStatus !== 'credentialsRequired' &&
              <p role="status">{t(lastStatus === 'failed' && personal ? 'credentialsFailed' : lastStatus)}</p>}
            {showCredentialCheck && (
              <CredentialCheck key={checkKey} panel={checkPanel} open={checkOpen}
                authentication={credentialAuth} discovery={discovery} t={t} />
            )}
            {lastStatus === 'failed' && discovery.retry && (
              <button type="button" className="taskButton" data-tone="outline" onClick={discovery.retry}>{t('retry')}</button>
            )}
          </div>
        </div>
        <div className="agentReveal agentToolResults" ref={toolPanel} data-open={Boolean(catalog)} inert={!catalog} aria-hidden={!catalog || undefined}>
          <div className="agentRevealClip">
            {lastCatalog && <ToolPolicies key={lastCatalog.address} tools={lastCatalog.tools}
              policies={lastCatalog.policies} t={t} change={change} />}
          </div>
        </div>
      </div>
    </AgentDisclosure>
  );
}
