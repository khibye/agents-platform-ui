import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Check, ListFilter } from 'lucide-react';
import { useLocale } from '../../../i18n';
import './agent-filter.css';

export function AgentFilter({ filter }) {
  const { t, dir } = useLocale();
  const { options, chosen, toggle, clear } = filter;
  if (!options.length) return null;
  const active = chosen.length > 0;
  const label = t('chat:history.filterByAgent');
  const hint = active ? t('chat:history.filterActive', { count: chosen.length }) : label;

  return (
    <Dropdown.Root dir={dir} modal={false}>
      <Dropdown.Trigger
        className="ico chatAgentFilterTrigger"
        data-filtered={active || undefined}
        aria-label={hint}
        data-hint={hint}
      >
        <ListFilter aria-hidden="true" />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content className="actionList chatAgentFilterMenu" aria-label={label}
          data-agent-filter-menu="" align="end" sideOffset={6} collisionPadding={10}>
          <Dropdown.Label className="agentFilterLabel">{label}</Dropdown.Label>
          {options.map(({ id, label: name }) => (
            <Dropdown.CheckboxItem key={id} checked={chosen.includes(id)} textValue={name}
              onCheckedChange={() => toggle(id)} onSelect={event => event.preventDefault()}>
              <span className="agentFilterCheck">
                <Dropdown.ItemIndicator><Check aria-hidden="true" /></Dropdown.ItemIndicator>
              </span>
              <bdi>{name}</bdi>
            </Dropdown.CheckboxItem>
          ))}
          <Dropdown.Separator />
          <Dropdown.Item disabled={!active} onSelect={clear}>
            {t('chat:history.clearAgentFilter')}
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
