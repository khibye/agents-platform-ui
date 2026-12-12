import { parseEndpoint } from '../endpoint';
import { isLoopbackHost } from '../../../../../services/transport/address/endpoints';

export const bookstoreEndpoint = 'http://localhost:8103/mcp';

export function previewSource(endpoint) {
  if (!endpoint) return null;
  const url = new URL(endpoint);
  if (url.protocol !== 'http:' || !isLoopbackHost(url.hostname) || url.pathname !== '/mcp') return null;
  if (url.port === '8103') return 'bookstore';
  return url.port === '5180' ? 'office' : null;
}

export function initialPolicies(tools, saved) {
  return Object.fromEntries(tools.map(({ name, reported }) => {
    const previous = saved?.[name];
    if (previous) {
      return [name, {
        ...previous,
        access: reported?.dangerous && previous.access === 'allow' ? 'approval' : previous.access,
        approvalOnEnable: previous.approvalOnEnable ?? undefined,
      }];
    }
    return [name, {
      access: reported?.dangerous === false ? 'allow' : 'approval',
      evidence: reported?.evidence ?? false,
      timeout: reported?.timeout ?? 5,
      max_calls_per_run: reported?.max_calls_per_run ?? 8,
    }];
  }));
}

export function validPolicies(tools, policies) {
  return Object.keys(policies ?? {}).length === tools.length && tools.every(({ name, reported }) => {
    const policy = policies?.[name];
    return policy && ['disabled', 'approval', 'allow'].includes(policy.access) &&
      !(reported?.dangerous && policy.access === 'allow') &&
      typeof policy.evidence === 'boolean' &&
      (policy.approvalOnEnable === undefined || typeof policy.approvalOnEnable === 'boolean') &&
      bounded(policy.timeout, 120) && bounded(policy.max_calls_per_run, 100);
  });
}

function bounded(value, max) {
  return Number.isInteger(value) && value >= 1 && value <= max;
}
