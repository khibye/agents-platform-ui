import { useMemo, useState } from "react";

export function useAgentFilter(chats, agents, locale) {
  const [selection, select] = useState([]);
  const options = useMemo(() => {
    if (!chats.length) return [];
    const catalog = new Map(agents.map(agent => [agent.id, agent]));
    const ids = new Set(chats.map(chat => chat.agentId).filter(Boolean));
    for (const agent of agents) {
      if (agent.available && agent.capabilities.includes("chat")) ids.add(agent.id);
    }
    return [...ids].map(id => {
      const agent = catalog.get(id);
      return { id, label: agent?.names?.[locale] || agent?.name || id };
    }).sort((a, b) => a.label.localeCompare(b.label, locale));
  }, [agents, chats, locale]);
  const chosen = selection.filter(id => options.some(option => option.id === id));
  const matches = useMemo(() => {
    const ids = new Set(selection);
    if (!ids.size || !options.some(option => ids.has(option.id))) return chats;
    return chats.filter(chat => ids.has(chat.agentId));
  }, [chats, options, selection]);
  function toggle(id) {
    select(current => {
      const visible = current.filter(value => options.some(option => value === option.id));
      return visible.includes(id) ? visible.filter(value => value !== id) : [...visible, id];
    });
  }

  return { options, chosen, matches, toggle, only: id => select([id]), clear: () => select([]) };
}
