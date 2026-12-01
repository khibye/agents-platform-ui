import { verifyDiscovery } from "./tokens/authority";
import { TokenRenewal } from "./tokens/renewal";
import { UserManager } from "oidc-client-ts";
import { IdentityProfile, type OrganizationAccount } from "./profile";
import { identitySettings } from "./settings";

const signedOutKey = "tact.organization.signed-out";

function routeFromState(state: unknown): string {
  if (typeof state !== "string") return "/";
  const url = new URL(state, location.origin);
  return url.origin === location.origin && url.pathname !== "/auth/callback"
    ? url.pathname + url.search + url.hash
    : "/";
}

export class OrganizationIdentity {
  private sdk?: UserManager;
  private verifier?: IdentityProfile;
  private get manager() {
    return (this.sdk ??= new UserManager(identitySettings()));
  }
  private get profile() {
    return (this.verifier ??= new IdentityProfile(this.manager));
  }
  private readonly tokens = new TokenRenewal(
    () => this.manager.getUser(),
    () => this.renew(),
  );
  private account?: OrganizationAccount;
  private navigation?: Promise<never>;

  get isSignedOut(): boolean {
    try {
      return sessionStorage.getItem(signedOutKey) === "true";
    } catch {
      // signIn reports blocked tab storage through the localized startup status.
      return false;
    }
  }

  async signIn(): Promise<OrganizationAccount> {
    sessionStorage.removeItem(signedOutKey);
    if (this.account) return this.account;
    if (location.pathname === "/auth/callback") {
      let route = "/";
      try {
        await this.validateIssuer();
        const user = await this.manager.signinRedirectCallback();
        route = routeFromState(user.state);
        this.account = await this.profile.verify(user);
        return this.account;
      } catch (error) {
        await this.manager.removeUser();
        throw error;
      } finally {
        history.replaceState(null, "", route);
      }
    }
    return this.redirect();
  }

  private async validateIssuer() {
    const metadata = await this.manager.metadataService.getMetadata();
    verifyDiscovery(metadata, this.manager.settings.authority, location.origin);
  }

  private redirect(prompt?: string): Promise<never> {
    this.navigation ??= this.navigate(prompt).catch((error) => {
      this.navigation = undefined;
      throw error;
    });
    return this.navigation;
  }

  private async navigate(prompt?: string): Promise<never> {
    await this.validateIssuer();
    await this.manager.clearStaleState();
    await this.manager.signinRedirect({
      nonce: crypto.randomUUID(),
      prompt,
      state: location.pathname + location.search + location.hash,
    });
    // The next document resolves the authorization-code callback.
    return new Promise<never>(() => {});
  }

  async accessToken(): Promise<string> {
    if (!this.account) return this.redirect();
    return this.tokens.access();
  }

  renewRejectedToken(rejected: string): Promise<string> {
    if (!this.account) return this.redirect();
    return this.tokens.rejected(rejected);
  }

  reauthenticate(): Promise<never> {
    if (this.navigation) return this.navigation;
    const key = "tact.organization.reauthenticated";
    if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) {
      const error = Object.assign(
        new Error("Organization sign-in could not authorize this service."),
        { status: 401 },
      );
      return Promise.reject(error);
    }
    sessionStorage.setItem(key, String(Date.now()));
    return this.redirect("login");
  }

  private async renew(): Promise<string> {
    try {
      const user = await this.manager.signinSilent();
      if (!user) return this.redirect();
      this.account = await this.profile.verify(user);
      return user.access_token;
    } catch (error) {
      if (
        error instanceof Error &&
        ["invalid_grant", "login_required", "interaction_required"].includes(
          String("error" in error ? error.error : error.message),
        )
      ) {
        return this.redirect();
      }
      throw error;
    }
  }

  async signOut(): Promise<void> {
    sessionStorage.setItem(signedOutKey, "true");
    this.account = undefined;
    await this.manager.signoutRedirect();
  }
}

export const identity = new OrganizationIdentity();
