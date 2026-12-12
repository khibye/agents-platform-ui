import { federationAuthority } from "./tokens/authority";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { User, UserManager } from "oidc-client-ts";

export type OrganizationAccount = Readonly<{
  subject: string;
  upn: string;
  name: string;
  groups: readonly string[];
}>;

export class IdentityProfile {
  private keys?: ReturnType<typeof createRemoteJWKSet>;

  private previous?: { idToken: string; account: OrganizationAccount };

  constructor(private readonly manager: UserManager) {}

  async verify(user: User): Promise<OrganizationAccount> {
    if (!user.id_token)
      throw new Error("The issuer did not supply an identity token.");
    // Refresh grants may omit an ID token. The SDK retains the originally
    // verified token in this case, while APIs validate the new access token.
    if (this.previous?.idToken === user.id_token) return this.previous.account;
    if (!this.keys) {
      const metadata = await this.manager.metadataService.getMetadata();
      if (
        metadata.issuer !== this.manager.settings.authority ||
        !metadata.jwks_uri
      ) {
        throw new Error("Invalid organizational issuer metadata.");
      }
      this.keys = createRemoteJWKSet(
        new URL(federationAuthority(metadata.jwks_uri, location.origin)),
      );
    }
    const { payload } = await jwtVerify(user.id_token, this.keys, {
      issuer: this.manager.settings.authority,
      audience: this.manager.settings.client_id,
      algorithms: ["RS256"],
      requiredClaims: ["sub", "iat", "exp"],
      clockTolerance: 10,
    });
    if (
      ((Array.isArray(payload.aud) && payload.aud.length > 1) ||
        payload.azp !== undefined) &&
      payload.azp !== this.manager.settings.client_id
    )
      throw new Error("Incorrect authorized party.");
    const upn = payload.upn || payload.preferred_username;
    if (
      typeof payload.sub !== "string" ||
      !payload.sub.trim() ||
      typeof upn !== "string" ||
      !upn.trim()
    )
      throw new Error("Missing organizational account claims.");
    if (this.previous && payload.sub !== this.previous.account.subject)
      throw new Error("The organizational session changed account.");
    const account = {
      subject: payload.sub,
      upn,
      groups: Array.isArray(payload.groups) ? payload.groups.filter(
        (group): group is string => typeof group === "string" && Boolean(group.trim()),
      ) : [],
      name: typeof payload.name === "string" ? payload.name : upn,
    };
    this.previous = { idToken: user.id_token, account };
    return account;
  }
}
