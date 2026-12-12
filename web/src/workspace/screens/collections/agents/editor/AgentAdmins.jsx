import { useRef, useState } from 'react';
import { Trash2, UsersRound } from 'lucide-react';
import { AgentDisclosure } from '../disclosure/AgentDisclosure';
import { AgentPager, agentPageSize } from '../disclosure/AgentPager';
import { normalizeGrant } from '../state/access';

export function AgentAdmins({ admins, setAdmins, creatorUpn, editable, t }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);
  const [pageStart, setPageStart] = useState(0);
  const emailInput = useRef(null);
  const creator = creatorUpn?.trim().toLowerCase();
  const grants = admins.filter(admin => admin.value.toLowerCase() !== creator);
  const total = grants.length + 1;
  const lastPageStart = Math.floor((total - 1) / agentPageSize) * agentPageSize;
  const start = Math.min(pageStart, lastPageStart);
  const end = Math.min(start + agentPageSize, total);
  function add() {
    const grant = normalizeGrant('address', value);
    if (!grant || grant.value === creator || admins.some(admin => admin.value.toLowerCase() === grant.value)) {
      setError(true);
      return;
    }
    setAdmins([...admins, grant]);
    setPageStart(Math.floor(total / agentPageSize) * agentPageSize);
    setValue('');
    setError(false);
  }
  function remove(admin, button) {
    const row = button.closest('li');
    const focus = row.nextElementSibling?.querySelector('button') ??
      row.previousElementSibling?.querySelector('button') ?? emailInput.current;
    focus?.focus({ preventScroll: true });
    setAdmins(admins.filter(item => item !== admin));
    if (start > 0 && total === start + 1) setPageStart(start - agentPageSize);
  }
  return (
    <AgentDisclosure icon={UsersRound} title={t('admins')}>
      <div className="agentSettingsBody agentAdminsBody">
        {editable && <div className="agentGrant">
          <label className="agentField">{t('recipient')}
            <input ref={emailInput} name="recipient" type="email" value={value} dir="ltr" maxLength={254} aria-invalid={error || undefined}
              placeholder="team@example.com" autoComplete="off"
              onChange={event => { setValue(event.target.value); setError(false); }}
              onKeyDown={event => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                add();
              }} />
          </label>
          <button className="taskButton" data-tone="outline" type="button" onClick={add}>{t('addAdmin')}</button>
        </div>}
        {error && <p role="alert" className="connectionError">{t('adminInvalid')}</p>}
        <div>
          <ul className="agentGrants" role="list"
            style={total > agentPageSize ? { '--agent-grant-page-size': agentPageSize } : undefined}>
            {start === 0 && <li className="agentCreator">
              <bdi>{creatorUpn || t('creatorNameUnavailable')}</bdi>
              <small>{t('creator')}</small>
            </li>}
            {grants.slice(Math.max(0, start - 1), end - 1).map(admin => (
              <li key={JSON.stringify(admin)}>
                <bdi>{admin.value}</bdi>
                {editable && <button className="ico agentGrantRemove" type="button" data-hint={t('remove')}
                  aria-label={t('removeGrant', { value: admin.value })}
                  onClick={event => remove(admin, event.currentTarget)}><Trash2 aria-hidden="true" /></button>}
              </li>
            ))}
          </ul>
          <AgentPager start={start} end={end} total={total} previousLabel={t('previousAdmins')}
            nextLabel={t('nextAdmins')} onPage={setPageStart} t={t} />
        </div>
      </div>
    </AgentDisclosure>
  );
}
