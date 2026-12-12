import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bot, Link2, Plus } from 'lucide-react';
import { initialPolicies } from '../state/tools';
import { usePreviewTools } from '../policies/use-preview-tools';
import { AgentImageField } from '../image/AgentImageField';
import { AgentAdmins } from './AgentAdmins';
import { normalizeGrant } from '../state/access';
import { parseEndpoint } from '../endpoint';
import { AgentTools } from './AgentTools';
import { AgentAuthentication } from '../authentication/AgentAuthentication';
import { defaultAuthentication, normalizeAuthentication } from '../authentication/definition';

export function AgentEditor({ agent, titleId, save, close, focusName, owner, creatorUpn, t }) {
  const errorId = useId();
  const nameInput = useRef(null);
  const endpointInput = useRef(null);
  const savingRef = useRef(false);
  const [newId] = useState(() => crypto.randomUUID());
  const [name, setName] = useState(agent?.name ?? '');
  const [endpoint, setEndpoint] = useState(agent?.endpoint ?? '');
  const [image, setImage] = useState(agent?.image ?? '');
  const [imageBusy, setImageBusy] = useState(false);
  const [admins, setAdmins] = useState(agent?.admins ?? []);
  const [authentication, setAuthentication] = useState(() => agent ? agent.authentication ?? null : defaultAuthentication);
  const [authExpanded, setAuthExpanded] = useState(false);
  const [credentialRequest, setCredentialRequest] = useState(0);
  const normalized = useMemo(() => normalizeAuthentication(authentication), [authentication]);
  const address = parseEndpoint(endpoint);
  const discovery = usePreviewTools(address, normalized, authentication === null);
  const [saving, setSaving] = useState(false);
  const busy = imageBusy || saving || discovery.status === 'loading';
  const requireGateway = authentication?.mode === 'organizational_sso';
  const blocked = discovery.status === 'gateway_registration_required' ||
    (discovery.status === 'failed' && authentication?.mode !== 'personal_headers');
  const { tools } = discovery;
  const [drafts, setDrafts] = useState({});
  const savedPolicies = drafts[address] ?? (address === parseEndpoint(agent?.endpoint ?? '') &&
    authentication?.mode === agent?.authentication?.mode ? agent?.policies : undefined);
  const catalog = useMemo(() => tools.length
    ? { address, tools, policies: initialPolicies(tools, savedPolicies) }
    : null, [address, tools, savedPolicies]);
  const policies = catalog?.policies ?? {};
  const [error, setError] = useState(null);

  useLayoutEffect(() => {
    if (focusName) nameInput.current?.focus({ preventScroll: true });
    if (agent) {
      const heading = nameInput.current?.closest('.agentEditorSection')?.querySelector('.agentEditorHeading');
      const viewport = heading?.closest('.work')?.getBoundingClientRect();
      if (heading && heading.getBoundingClientRect().top < (viewport?.top ?? 0)) {
        heading.scrollIntoView({
          block: 'center',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }
    }
  }, [agent, focusName]);

  function changeEndpoint(value) {
    setEndpoint(value);
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || savingRef.current || blocked) return;
    if (!name.trim() || !address) {
      setError(name.trim() ? 'endpointInvalid' : 'nameRequired');
      (name.trim() ? endpointInput : nameInput).current?.focus();
      return;
    }
    if (authentication && !normalized) {
      setError('authenticationInvalid');
      return;
    }
    if (requireGateway && discovery.status !== 'ready') return;
    const recipient = String(new FormData(event.currentTarget).get('recipient') ?? '').trim();
    const grant = normalizeGrant('address', recipient);
    if (recipient && !grant) {
      setError('adminInvalid');
      return;
    }
    const addGrant = grant && grant.value !== creatorUpn?.trim().toLowerCase() &&
      !admins.some(admin => admin.value.toLowerCase() === grant.value);
    const nextAdmins = addGrant ? [...admins, grant] : admins;
    savingRef.current = true;
    setSaving(true);
    try {
      if (await save({
        newId, name, endpoint, tools, policies, admins: nextAdmins, image, authentication: normalized,
        keepPolicies: discovery.status !== 'ready',
      }, agent?.id)) close();
      else setError('invalid');
    } catch {
      setError('registrationFailed');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="agentEditor" aria-labelledby={titleId} noValidate onSubmit={submit}
      onKeyDown={event => {
        if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
        event.preventDefault();
        close();
      }}>
      <div className="agentEditorBody">
        <div className="agentBasics">
          <label className="agentField">
            <span><Bot aria-hidden="true" />{t('name')}</span>
            <input ref={nameInput} name="agentName" dir="auto" required maxLength={80} value={name}
              aria-invalid={error === 'nameRequired' || undefined}
              onChange={event => { setName(event.target.value); setError(null); }} />
          </label>
          <label className="agentField">
            <span><Link2 aria-hidden="true" />{t('endpoint')}</span>
            <input ref={endpointInput} type="url" dir="ltr" required value={endpoint} maxLength={2048}
              placeholder="https://mcp.example.com/mcp" aria-describedby={error === 'endpointInvalid' ? errorId : undefined}
              aria-invalid={error === 'endpointInvalid' || undefined}
              autoComplete="off" spellCheck={false} onChange={event => changeEndpoint(event.target.value)} />
          </label>
          <AgentImageField image={image} setImage={setImage} setBusy={setImageBusy} t={t} />
        </div>
        <AgentAuthentication value={authentication}
          setValue={value => { setAuthentication(value); setDrafts({}); setError(null); }}
          discovery={discovery}
          expanded={authExpanded} onExpandedChange={setAuthExpanded} request={credentialRequest} t={t} />
        <div className="agentEditorSettings">
          <AgentTools catalog={catalog} discovery={discovery} address={address} t={t}
            personal={authentication?.mode === 'personal_headers'}
            credentialAuth={address && normalized?.mode === 'personal_headers' ? normalized : null}
            onCredentialSetup={() => {
              setAuthExpanded(true);
              setCredentialRequest(previous => previous + 1);
            }}
            change={(name, patch) => setDrafts(current => ({
              ...current,
              [address]: { ...policies, ...current[address], [name]: { ...policies[name], ...current[address]?.[name], ...patch } },
            }))} />
          <AgentAdmins admins={admins} setAdmins={setAdmins} creatorUpn={creatorUpn} editable={owner} t={t} />
        </div>
      </div>
      <footer className="agentEditorFooter">
        {error && <p className="connectionError" id={errorId} role="alert">{t(error)}</p>}
        <div className="connectionFormActions">
          <button className="taskButton" data-tone="quiet" type="button" onClick={close}>{t('cancel')}</button>
          <button className={agent ? 'taskButton' : 'taskButton agentCreateButton'} data-tone="primary" type="submit"
            aria-busy={busy || undefined} aria-disabled={busy || undefined}
            disabled={blocked}>
            {!agent && <Plus aria-hidden="true" />}
            {t(agent ? 'save' : 'create')}
          </button>
        </div>
      </footer>
    </form>
  );
}
