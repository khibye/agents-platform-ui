import { useId, useState } from 'react';
import { Check, CodeXml, Minus } from 'lucide-react';
import { AgentPager, agentPageSize } from '../disclosure/AgentPager';
import { ToolPolicy } from './ToolPolicy';
import '../../presentation/tool-policies.css';

function toggleTool(tool, policy, enabled) {
  const approval = tool.reported?.dangerous === true || (policy.access === 'disabled'
    ? policy.approvalOnEnable ?? tool.reported?.dangerous ?? true
    : policy.access === 'approval');
  return enabled
    ? { access: approval ? 'approval' : 'allow', approvalOnEnable: undefined }
    : { access: 'disabled', approvalOnEnable: approval };
}

export function ToolPolicies({ tools, policies, change, t }) {
  const [selected, setSelected] = useState(tools[0].name);
  const panelId = useId();
  const selectedIndex = tools.findIndex(tool => tool.name === selected);
  const current = tools[selectedIndex];
  const start = Math.floor(selectedIndex / agentPageSize) * agentPageSize;
  const end = Math.min(start + agentPageSize, tools.length);

  return (
    <div className="agentPolicyLayout">
      <div className="agentPolicyNavigation">
        <ul className="agentPolicyIndex" role="list">
          {tools.slice(start, end).map(tool => {
            const policy = policies[tool.name];
            const enabled = policy.access !== 'disabled';
            const AvailabilityIcon = enabled ? Check : Minus;
            return (
              <li key={tool.name} className="agentPolicyRow">
                <button type="button" className="agentPolicySelect" aria-current={tool.name === selected ? 'true' : undefined}
                  aria-controls={panelId} onClick={() => setSelected(tool.name)}>
                  <CodeXml aria-hidden="true" />
                  <bdi>{tool.name}</bdi>
                </button>
                <button type="button" className="ico agentToolAvailability" aria-label={t('enableTool', { name: tool.name })}
                  aria-pressed={enabled} data-hint={t(enabled ? 'disableTool' : 'enableTool', { name: tool.name })}
                  onClick={() => change(tool.name, toggleTool(tool, policy, !enabled))}>
                  <AvailabilityIcon aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <AgentPager start={start} end={end} total={tools.length} previousLabel={t('previousTools')}
          nextLabel={t('nextTools')} onPage={index => setSelected(tools[index].name)} t={t} />
      </div>
      <ToolPolicy key={selected} panelId={panelId} tool={current} policy={policies[selected]} t={t}
        change={patch => change(selected, patch)} />
    </div>
  );
}
