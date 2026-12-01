import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthorizedFetch } from '../../../src/services/transport/http/authorized-fetch.ts';
const credentials = {
  accessToken: async () => 'one',
  renewRejectedToken: async (rejected) => {
    assert.equal(rejected, 'one');
    return 'two';
  },
  reauthenticate: async () => {
    throw Error('reauth');
  },
};
test('one explicit 401 renews the rejected token and preserves the identical command request', async () => {
  const seen = [];
  const transport = new AuthorizedFetch(credentials, async (_url, options) => {
    seen.push([options.headers.get('authorization'), options.body, options.redirect]);
    return new Response(null, { status: seen.length === 1 ? 401 : 200 });
  });
  await transport.send('https://api/settings', { method: 'POST', body: '{"request_id":"one"}' });
  assert.deepEqual(seen, [
    ['Bearer one', '{"request_id":"one"}', 'error'],
    ['Bearer two', '{"request_id":"one"}', 'error'],
  ]);
});
test('network ambiguity never automatically resubmits the command; second 401 returns to SSO', async () => {
  let count = 0;
  const failing = new AuthorizedFetch(credentials, async () => {
    count++;
    throw new TypeError('offline');
  });
  await assert.rejects(failing.send('https://api/write', { method: 'POST' }));
  assert.equal(count, 1);
  const rejected = new AuthorizedFetch(
    credentials,
    async () => new Response(null, { status: 401 }),
  );
  await assert.rejects(rejected.send('https://api/write', { method: 'POST' }), /reauth/);
});
