const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function federationAuthority(
  configured: string | undefined,
  site: string,
): string {
  if (!configured && !loopback.has(new URL(site).hostname)) {
    throw new Error("An organizational issuer must be configured.");
  }
  const url = new URL(configured || "http://localhost:8100");
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        loopback.has(url.hostname) &&
        loopback.has(new URL(site).hostname)
      ))
  ) {
    throw new Error("Invalid organizational issuer address.");
  }
  return url.href.replace(/\/$/, "");
}

type DiscoveryMetadata = {
  issuer?: string;
  authorization_endpoint?: string;
  token_endpoint?: string;
  jwks_uri?: string;
  end_session_endpoint?: string;
};

export function verifyDiscovery(
  metadata: DiscoveryMetadata,
  authority: string,
  site: string,
) {
  if (metadata.issuer !== authority)
    throw new Error("Invalid organizational issuer metadata.");
  for (const endpoint of [
    metadata.authorization_endpoint,
    metadata.token_endpoint,
    metadata.jwks_uri,
  ]) {
    if (!endpoint) throw new Error("Missing organizational endpoint.");
    federationAuthority(endpoint, site);
  }
  if (metadata.end_session_endpoint)
    federationAuthority(metadata.end_session_endpoint, site);
}
