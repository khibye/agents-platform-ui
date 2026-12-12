export function normalizeAddress(input) {
  const value = typeof input === 'string' ? input.trim().toLowerCase() : '';
  return value.length <= 254 && /^[^\s@\p{C}]+@[^\s@\p{C}]+\.[^\s@\p{C}.]+$/u.test(value) ? value : null;
}

export function normalizeGrant(type, input) {
  const value = typeof input === 'string' ? input.trim() : '';
  if (type === 'address') {
    const address = normalizeAddress(value);
    return address ? { type, value: address } : null;
  }
  if (!['user', 'group'].includes(type) || !value || value.length > 254 || /[\s\p{C}]/u.test(value)) return null;
  if (type === 'user' && !/^[^@]+(?:@[^@]+)?$/.test(value)) return null;
  return { type, value: type === 'user' ? value.toLowerCase() : value };
}

export function canManageAgent(agent, account) {
  if (!account?.subject || !agent) return false;
  if (agent.creator === account.subject) return true;
  return agent.admins.some(({ type, value }) => {
    if (type === 'user') return value === account.upn.trim().toLowerCase();
    if (type === 'group') return account.groups.includes(value);
    return value === normalizeAddress(account.upn) || account.groups.some(group => normalizeAddress(group) === value);
  });
}
