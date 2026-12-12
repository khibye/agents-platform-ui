import { useId } from 'react';

const limits = [
  { key: 'timeout', label: 'timeout', description: 'timeoutDescription', max: 120 },
  { key: 'max_calls_per_run', label: 'callLimit', description: 'callLimitDescription', max: 100 },
];

function PolicySwitch({ label, description, checked, disabled, onChange }) {
  const id = useId();
  return (
    <label className="agentPolicySwitch">
      <span className="agentPolicyCopy">
        <span id={`${id}-label`}>{label}</span>
        <small id={`${id}-description`}>{description}</small>
      </span>
      <span className="agentSwitchControl">
        <input type="checkbox" role="switch" checked={checked} disabled={disabled}
          aria-labelledby={`${id}-label`} aria-describedby={`${id}-description`}
          onChange={event => onChange(event.target.checked)} />
        <span className="agentSwitchTrack" aria-hidden="true" />
      </span>
    </label>
  );
}

export function ToolPolicy({ tool, policy, change, t, panelId }) {
  const fieldId = useId();
  const { name, reported } = tool;
  const enabled = policy.access !== 'disabled';
  const required = reported?.dangerous === true;
  const requiresApproval = required || (enabled
    ? policy.access === 'approval'
    : policy.approvalOnEnable ?? reported?.dangerous ?? true);
  const matchesReport = reported && enabled && requiresApproval === reported.dangerous &&
    policy.evidence === reported.evidence && policy.timeout === reported.timeout &&
    policy.max_calls_per_run === reported.max_calls_per_run;

  return (
    <section className="agentPolicyPanel" id={panelId} aria-labelledby={`${fieldId}-tool`}>
      <header className="agentPolicyHeading">
        <h4 id={`${fieldId}-tool`}><bdi>{name}</bdi></h4>
        {reported && <small>{t(matchesReport ? 'reported' : 'setHere')}</small>}
      </header>
      <div className="agentMetadata">
        <PolicySwitch label={t('approval')} description={t(required ? 'dangerousRequired' : 'dangerousDescription')}
          checked={requiresApproval} disabled={required}
          onChange={checked => change(enabled
            ? { access: checked ? 'approval' : 'allow' }
            : { approvalOnEnable: checked })} />
        <PolicySwitch label={t('evidence')} description={t('evidenceDescription')}
          checked={policy.evidence} onChange={checked => change({ evidence: checked })} />
        {limits.map(({ key, label, description, max }) => (
          <div className="agentField" key={key}>
            <label htmlFor={`${fieldId}-${key}`}>{t(label)}</label>
            <input id={`${fieldId}-${key}`} aria-describedby={`${fieldId}-${key}-help`}
              type="number" min="1" max={max} required dir="ltr" value={policy[key]}
              onChange={event => change({ [key]: event.target.valueAsNumber || '' })} />
            <small id={`${fieldId}-${key}-help`}>{t(description)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
