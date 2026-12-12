import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canManageAgent, normalizeAddress, normalizeGrant } from '../../../src/workspace/screens/collections/agents/state/access.js';

const agent = {
  creator: 'owner',
  admins: [normalizeGrant('user', ' Member@Example.com '), normalizeGrant('group', 'Ops')],
};

test('management requires the creator or an exact user or group grant', () => {
  assert.equal(canManageAgent(agent, { subject: 'owner', upn: 'owner@example.com', groups: [] }), true);
  assert.equal(canManageAgent(agent, { subject: 'member', upn: 'MEMBER@example.com', groups: [] }), true);
  assert.equal(canManageAgent(agent, { subject: 'member', upn: 'other@example.com', groups: ['Ops'] }), true);
  assert.equal(canManageAgent(agent, { subject: 'other', upn: 'other@example.com', groups: ['ops'] }), false);
  assert.equal(canManageAgent(agent, { subject: 'other', upn: 'other@example.com', groups: [] }), false);
  assert.equal(canManageAgent(agent, null), false);
});

test('only explicit, nonempty recipients can be added', () => {
  assert.equal(normalizeGrant('user', '@example.com'), null);
  assert.equal(normalizeGrant('group', 'group one'), null);
  assert.equal(normalizeGrant('anything', 'Ops'), null);
});

test('an address grant accepts a matching user and all members of a matching claimed group', () => {
  const shared = {
    creator: 'owner',
    admins: [
      normalizeGrant('address', '  Blabla@Try.Bro  '),
      normalizeGrant('address', 'Direct@Try.Bro'),
    ],
  };
  assert.deepEqual(shared.admins[0], { type: 'address', value: 'blabla@try.bro' });
  assert.equal(canManageAgent(shared, {
    subject: 'charlie', upn: 'charlie@try.bro', groups: ['Blabla@try.bro'],
  }), true);
  assert.equal(canManageAgent(shared, {
    subject: 'john', upn: 'john@try.bro', groups: ['other@try.bro', 'blabla@try.bro'],
  }), true);
  assert.equal(canManageAgent(shared, {
    subject: 'direct', upn: 'DIRECT@TRY.BRO', groups: [],
  }), true);
  assert.equal(canManageAgent(shared, {
    subject: 'unrelated', upn: 'unrelated@try.bro', groups: ['similar-blabla@try.bro'],
  }), false);
});

test('new grants require an email address rather than a bare sign-in name or group ID', () => {
  assert.equal(normalizeAddress('charlie'), null);
  assert.equal(normalizeAddress('library-ops'), null);
  assert.equal(normalizeGrant('address', 'not-an-address@example'), null);
  assert.equal(normalizeGrant('address', 'a b@try.bro'), null);
  assert.equal(normalizeGrant('address', null), null);
});
