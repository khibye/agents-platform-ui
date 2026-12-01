import { serviceAddress } from './transport/address/endpoints';
const site = location.origin;
const vars = import.meta.env;
export const services = Object.freeze({
  agentOrigins: String(vars.VITE_AGENT_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => new URL(serviceAddress(s, 8000, site)).origin),
  core: serviceAddress(vars.VITE_CORE_URL, 8000, site),
  workspace: serviceAddress(vars.VITE_WORKSPACE_URL, 8101, site),
  evidenceOrigins: String(vars.VITE_EVIDENCE_ORIGINS || '')
    .split(',')
    .map((s) => new URL(serviceAddress(s.trim() || undefined, 5174, site)).origin),
});
