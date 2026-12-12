import { ArrowLeft, ArrowRight, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { AgentDisclosure } from '../disclosure/AgentDisclosure';
import { useExitValue } from '../../../../../ui/motion/use-exit-value';
import { authLimit, defaultAuthentication, emptyHeader } from './definition';
import './agent-authentication.css';

function focusFromPolicies(target) {
  if (!target) return;
  target.focus({ preventScroll: true });
  const { top, bottom } = target.getBoundingClientRect();
  const body = target.closest('.agentEditorBody')?.getBoundingClientRect();
  const canvas = target.closest('.work')?.getBoundingClientRect();
  const visibleTop = Math.max(0, body?.top ?? 0, canvas?.top ?? 0);
  const visibleBottom = Math.min(window.innerHeight, body?.bottom ?? Infinity, canvas?.bottom ?? Infinity);
  if (top < visibleTop || bottom > visibleBottom) {
    target.scrollIntoView({
      block: 'nearest',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
}

function HeaderFields({ header, index, update, t }) {
  const format = useId();
  return (
    <div className="agentAuthHeader" role="group" aria-label={t('credentialNumber', { count: index + 1 })}>
      <label className="agentField">
        <span>{t('headerName')}</span>
        <input dir="ltr" value={header.name} placeholder="Authorization" autoComplete="off"
          maxLength={64} spellCheck={false} onChange={event => update('name', event.target.value)} />
      </label>
      <label className="agentField">
        <span>{t('credentialLabel')}</span>
        <input dir="auto" value={header.label} maxLength={80} onChange={event => update('label', event.target.value)} />
      </label>
      <label className="agentField">
        <span>{t('credentialInstructions')}</span>
        <textarea dir="auto" value={header.instructions} rows={1} maxLength={500}
          onChange={event => update('instructions', event.target.value)} />
      </label>
      <fieldset className="agentField agentAuthFormat">
        <legend>{t('valueFormat')}</legend>
        <div className="agentAuthOptions">
          {['raw', 'bearer'].map(option => (
            <label key={option}>
              <input type="radio" name={format} checked={header.format === option}
                onChange={() => update('format', option)} />
              <span>{option === 'raw' ? t('rawValue') : 'Bearer'}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function AgentAuthentication({ value, setValue, discovery, expanded, onExpandedChange, request, t }) {
  const modes = useId();
  const warning = useRef(null);
  const personalRegion = useRef(null);
  const addButton = useRef(null);
  const lastRequest = useRef(0);
  const showWarning = discovery.status === 'gateway_registration_required';
  const warningText = useExitValue(showWarning ? t('gatewayRegistrationRequired') : null, warning);
  const personal = value?.mode === 'personal_headers';
  const headers = useExitValue(personal ? value.headers : null, personalRegion) ?? [];
  const [selected, setSelected] = useState(0);
  const index = Math.max(0, Math.min(selected, headers.length - 1));
  const header = headers[index];
  const method = personal ? 'personalHeaders' : value ? 'organizationalSso' : 'existingAuthentication';

  useLayoutEffect(() => {
    if (!request || request === lastRequest.current) return;
    lastRequest.current = request;
    const target = personalRegion.current?.querySelector('.agentAuthHeader input') ?? addButton.current;
    focusFromPolicies(target);
  }, [request]);

  function select(mode) {
    if (mode === value?.mode) return;
    setSelected(0);
    setValue(mode === 'organizational_sso'
      ? defaultAuthentication : { mode, headers: [emptyHeader] });
  }

  function setHeaders(headers) {
    setValue({ mode: 'personal_headers', headers });
  }

  const controls = (
    <>
      <button ref={addButton} type="button" className="agentAuthAction" disabled={headers.length >= authLimit}
        onClick={() => {
          setSelected(headers.length);
          setHeaders([...headers, emptyHeader]);
        }}>
        <Plus aria-hidden="true" />{t('addCredential')}
      </button>
      {header && (
        <div className="agentAuthPager">
          {headers.length > 1 && <>
            <button type="button" className="ico" aria-label={t('previousCredential')} aria-disabled={index === 0}
              onClick={() => { if (index > 0) setSelected(index - 1); }}><ArrowLeft aria-hidden="true" /></button>
            <span role="status">{t('credentialPosition', { current: index + 1, total: headers.length })}</span>
            <button type="button" className="ico" aria-label={t('nextCredential')} aria-disabled={index === headers.length - 1}
              onClick={() => { if (index < headers.length - 1) setSelected(index + 1); }}><ArrowRight aria-hidden="true" /></button>
          </>}
          <button className="ico agentAuthRemove" type="button" aria-label={t('removeCredential', { count: index + 1 })}
            onClick={() => {
              if (headers.length === 1) addButton.current?.focus({ preventScroll: true });
              setSelected(Math.min(index, headers.length - 2));
              setHeaders(headers.filter((_, position) => position !== index));
            }}><Trash2 aria-hidden="true" /></button>
        </div>
      )}
    </>
  );

  return (
    <div className="agentAuthentication">
      <AgentDisclosure icon={KeyRound} title={t('authentication')} label={t('authentication')}
        detail={t(method)} expanded={expanded} onExpandedChange={onExpandedChange}>
        <div className="agentAuthBody">
          <fieldset className="agentAuthModes">
            <legend className="agentAuthVisuallyHidden">{t('authenticationMethod')}</legend>
            <div className="agentAuthOptions">
              {['organizational_sso', 'personal_headers'].map(mode => (
                <label key={mode}>
                  <input type="radio" name={modes} checked={value?.mode === mode} onChange={() => select(mode)} />
                  <span>{t(mode === 'organizational_sso' ? 'organizationalSso' : 'personalHeaders')}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p>{t(method + 'Help')}</p>
          <div className="agentReveal" ref={personalRegion} data-open={personal}
            inert={!personal} aria-hidden={!personal || undefined}>
            <div className="agentRevealClip">
              <div className="agentAuthHeaders">
                {header && (
                  <HeaderFields header={header} index={index} t={t}
                    update={(field, value) => setHeaders(headers.map((entry, position) =>
                      position === index ? { ...entry, [field]: value } : entry))} />
                )}
                <div className="agentAuthToolbar">{controls}</div>
              </div>
            </div>
          </div>
        </div>
      </AgentDisclosure>
      <div className="agentReveal agentAuthWarning" data-open={showWarning} ref={warning}
        inert={!showWarning} aria-hidden={!showWarning || undefined}>
        <div className="agentRevealClip">
          {warningText && (
            <div className="agentAuthWarningActions">
              <p role="alert">{warningText}</p>
              <button type="button" className="taskButton" data-tone="quiet" onClick={discovery.retry}>
                {t('recheckGateway')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
