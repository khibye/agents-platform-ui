import test from 'node:test';
import assert from 'node:assert/strict';
import { DesktopCompletions } from '../../../src/services/notifications/delivery/desktop.js';

function environment() {
  const sent = [], errors = [], opened = [], storage = new Map();
  let focused = false, visible = false, enabled = true;
  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  globalThis.window = { focus: () => { focused = true; } };
  globalThis.document = {
    get visibilityState() { return visible ? 'visible' : 'hidden'; },
    hasFocus: () => focused,
  };
  globalThis.Notification = class {
    static permission = 'granted';
    constructor(title, options) { Object.assign(this, { title, ...options }); sent.push(this); }
    close() { this.closed = true; this.onclose?.(); }
  };
  const settings = {
    enabled: () => enabled,
    title: () => 'Answer ready',
    body: agent => `${agent} finished`,
    select: id => opened.push(id),
  };
  const delivery = new DesktopCompletions('account', () => settings, code => errors.push(code));
  return {
    delivery, sent, errors, opened,
    attention: (v, f) => { visible = v; focused = f; },
    disable: () => { enabled = false; },
  };
}
const event = { threadId: 'chat', runId: 'run', agentId: 'books' };

test('background completion alerts once and click opens the originating conversation', async () => {
  const e = environment();
  await e.delivery.receive(event);
  await e.delivery.receive(event);
  assert.equal(e.sent.length, 1);
  assert.equal(e.sent[0].body, 'books finished');
  e.sent[0].onclick();
  assert.deepEqual(e.opened, ['chat']);
  assert.equal(document.hasFocus(), true);
  assert.equal(e.sent[0].closed, true);
});

test('foreground completion is consumed without a delayed alert on blur', async () => {
  const e = environment();
  e.attention(true, true);
  await e.delivery.receive(event);
  e.attention(false, false);
  await e.delivery.receive(event);
  assert.equal(e.sent.length, 0);
});

test('an unfocused visible window alerts, but denied permission and disabled settings do not', async () => {
  const e = environment();
  e.attention(true, false);
  await e.delivery.receive(event);
  assert.equal(e.sent.length, 1);
  Notification.permission = 'denied';
  await e.delivery.receive({ ...event, runId: 'next' });
  e.disable();
  Notification.permission = 'granted';
  await e.delivery.receive({ ...event, runId: 'third' });
  assert.equal(e.sent.length, 1);
});

test('session cleanup closes notifications and makes old clicks inert', async () => {
  const e = environment();
  await e.delivery.receive(event);
  e.delivery.close();
  e.sent[0].onclick();
  await e.delivery.receive({ ...event, runId: 'next' });
  assert.equal(e.sent[0].closed, true);
  assert.equal(e.sent.length, 1);
  assert.deepEqual(e.opened, []);
});

test('notification construction failure reports notification failure rather than a storage error', async () => {
  const e = environment();
  globalThis.Notification = class {
    static permission = 'granted';
    constructor() { throw new Error('Notifications unavailable'); }
  };
  await e.delivery.receive(event);
  assert.deepEqual(e.errors, ['enableFailed']);
});
