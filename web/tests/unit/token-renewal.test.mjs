import test from "node:test";
import assert from "node:assert/strict";
import { TokenRenewal } from "../../src/identity/tokens/renewal.ts";

test("simultaneous early rejections share one renewal, late stale 401s reuse the new credential", async () => {
  let token = "first",
    renewals = 0;
  const gate = new TokenRenewal(
    async () => ({ access_token: token, expires_in: 600 }),
    async () => {
      renewals++;
      await new Promise((resolve) => setTimeout(resolve, 5));
      return (token = "second");
    },
  );
  assert.equal(await gate.access(), "first");
  assert.deepEqual(
    await Promise.all([gate.rejected("first"), gate.rejected("first")]),
    ["second", "second"],
  );
  assert.equal(await gate.rejected("first"), "second");
  assert.equal(renewals, 1);
});

test("expiry refreshes and failed refresh releases the single-flight slot", async () => {
  let count = 0;
  const gate = new TokenRenewal(
    async () => ({ access_token: "old", expires_in: 0 }),
    async () => {
      if (++count === 1) throw Error("network");
      return "fresh";
    },
  );
  await assert.rejects(gate.access(), /network/);
  assert.equal(await gate.access(), "fresh");
});

import { federationAuthority } from "../../src/identity/tokens/authority.ts";
test("issuer configuration permits local testing and requires an explicit HTTPS issuer outside loopback", () => {
  assert.equal(
    federationAuthority(undefined, "http://localhost:5173"),
    "http://localhost:8100",
  );
  assert.throws(() =>
    federationAuthority(undefined, "https://workspace.example.test"),
  );
  assert.throws(() =>
    federationAuthority(
      "http://id.example.test",
      "https://workspace.example.test",
    ),
  );
  assert.equal(
    federationAuthority(
      "https://id.example.test/adfs/",
      "https://workspace.example.test",
    ),
    "https://id.example.test/adfs",
  );
});

test("discovery binds protocol endpoints to a trusted issuer before any redirect", async () => {
  const { verifyDiscovery } =
    await import("../../src/identity/tokens/authority.ts");
  const site = "https://workspace.example.test";
  const issuer = "https://adfs.example.test/adfs";
  const metadata = {
    issuer,
    authorization_endpoint: issuer + "/authorize",
    token_endpoint: issuer + "/token",
    jwks_uri: issuer + "/keys",
    end_session_endpoint: issuer + "/logout",
  };
  assert.doesNotThrow(() => verifyDiscovery(metadata, issuer, site));
  for (const change of [
    { issuer: "https://another.example.test" },
    { token_endpoint: "http://unsuitable.example/token" },
    { token_endpoint: "http://localhost:8100/token" },
    { authorization_endpoint: undefined },
    { end_session_endpoint: "https://user:password@adfs.example.test/logout" },
  ])
    assert.throws(() =>
      verifyDiscovery({ ...metadata, ...change }, issuer, site),
    );
});
