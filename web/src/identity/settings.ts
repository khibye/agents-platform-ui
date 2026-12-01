import { federationAuthority } from './tokens/authority';
import { InMemoryWebStorage, WebStorageStateStore, type UserManagerSettings } from 'oidc-client-ts';

export function identitySettings(): UserManagerSettings {
  return {
    authority: federationAuthority(import.meta.env.VITE_OIDC_ISSUER, location.origin),
    client_id: import.meta.env.VITE_OIDC_CLIENT_ID || 'tact-web',
    redirect_uri: new URL('/auth/callback', location.origin).href,
    post_logout_redirect_uri: new URL('/', location.origin).href,
    response_type: 'code',
    scope: import.meta.env.VITE_OIDC_SCOPE || 'openid profile workspace offline_access',
    resource: import.meta.env.VITE_OIDC_RESOURCE || 'tact-platform',
    loadUserInfo: false,
    monitorSession: false,
    automaticSilentRenew: false,
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
    redirectMethod: 'replace',
  };
}
