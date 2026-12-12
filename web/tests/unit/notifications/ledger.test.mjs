import test from 'node:test';
import assert from 'node:assert/strict';
import { CompletionLedger } from '../../../src/services/notifications/delivery/ledger.js';

test('corrupt delivery receipts recover without blocking future completion alerts', async () => {
  for (const stored of ['{broken', '{}', '[null, 3, "old"]']) {
    let value = stored, count = 0;
    globalThis.localStorage = {
      getItem: () => value,
      setItem: (_key, next) => { value = next; },
    };
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    const ledger = new CompletionLedger('account');
    await ledger.claim('new', () => { count++; });
    await ledger.claim('new', () => { count++; });
    assert.equal(count, 1);
    assert.ok(JSON.parse(value).includes('new'));
  }
});
