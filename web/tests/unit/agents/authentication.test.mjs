import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultAuthentication, normalizeAuthentication } from '../../../src/workspace/screens/collections/agents/authentication/definition.js';

const personal = headers => ({ mode: 'personal_headers', headers });
const header = { name: 'Authorization', label: 'Access token', instructions: 'Open account settings.', format: 'bearer' };

test('authentication metadata contains definitions only, with no usable credential values', () => {
  assert.deepEqual(normalizeAuthentication({
    mode: 'organizational_sso',
    headers: [{ ...header, value: 'unused' }],
  }), defaultAuthentication);
  assert.deepEqual(normalizeAuthentication(personal([
    { ...header, name: '  Authorization ', label: 'Access token ', value: 'redacted' },
  ])), personal([header]));
});

test('invalid, reserved and duplicate header names cannot be registered', () => {
  for (const name of ['Accept', 'Host', 'Authorization:Bearer', 'X-Mcp-X-Api-Key', 'MCP-Session-ID', 'X-Tact-Run']) {
    assert.equal(normalizeAuthentication(personal([{ ...header, name }])), null);
  }
  assert.equal(normalizeAuthentication(personal([header, { ...header, name: 'authorization' }])), null);
  assert.equal(normalizeAuthentication(personal([{ ...header, instructions: '' }])), null);
  assert.equal(normalizeAuthentication(personal([{ ...header, format: 'basic' }])), null);
  assert.equal(normalizeAuthentication(personal([])), null);
});
