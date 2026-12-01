import assert from 'node:assert/strict';
import test from 'node:test';
import { LiveEdge } from '../../../../src/conversation/transcript/reading/live-edge.ts';

function viewport() {
  return {
    height: 200,
    top: 0,
    clientHeight: 100,
    get scrollHeight() { return this.height; },
    get scrollTop() { return this.top; },
    set scrollTop(value) { this.top = Math.min(this.height - this.clientHeight, value); },
    style: { setProperty() {} },
  };
}

test('content growth alone retains follow intent even when it exposes a temporary gap', () => {
  const pane = viewport();
  const edge = new LiveEdge(() => {});
  edge.sync(pane);
  pane.height += 100;
  edge.observe(pane);
  edge.sync(pane);
  assert.equal(pane.top, 200);
});

test('earlier-message navigation persists through reflow until explicitly returning to latest', () => {
  const pane = viewport();
  const edge = new LiveEdge(() => {});
  edge.sync(pane);
  pane.scrollTop = 25;
  edge.observe(pane);
  pane.height += 80;
  edge.sync(pane);
  assert.equal(pane.top, 25);
  edge.attach();
  edge.sync(pane);
  assert.equal(pane.top, 180);
});

test('activity layout alone cannot advertise unread content; navigation or incoming content can', () => {
  const pane = viewport();
  let jump;
  const edge = new LiveEdge(value => { jump = value; });
  edge.sync(pane);
  edge.inspect(pane);
  pane.height += 100;
  edge.sync(pane);
  assert.equal(jump, false);
  edge.inspect(pane);
  edge.sync(pane);
  assert.equal(jump, false);
  edge.receivedContent();
  edge.sync(pane);
  assert.equal(jump, true);
  edge.inspect(pane);
  edge.sync(pane);
  assert.equal(jump, true);
  edge.attach();
  edge.sync(pane);
  assert.equal(jump, false);
  edge.inspect(pane);
  pane.height += 100;
  pane.scrollTop -= 80;
  edge.observe(pane);
  assert.equal(jump, true);
});

test('pending activity follows the physical bottom until the control reaches its limit', () => {
  const pane = viewport();
  const edge = new LiveEdge(() => {});
  let limit = 130;
  edge.inspect(pane, () => limit);
  edge.sync(pane);
  assert.equal(pane.top, 100);
  pane.height += 100;
  edge.sync(pane);
  assert.equal(pane.top, 130);
  limit = undefined;
  pane.height += 80;
  edge.sync(pane);
  assert.equal(pane.top, 130);
});

test('when a short pending flow fit completely, the arriving answer follows naturally', () => {
  const pane = viewport();
  const edge = new LiveEdge(() => {});
  let limit = 150;
  edge.inspect(pane, () => limit);
  edge.sync(pane);
  limit = undefined;
  pane.height += 100;
  edge.receivedContent();
  edge.sync(pane);
  assert.equal(pane.top, 200);
});

test('a newly required decision below capped activity makes the jump affordance available', () => {
  const pane = viewport();
  let jump;
  const edge = new LiveEdge(value => { jump = value; });
  let limit = 24;
  edge.inspect(pane, () => limit);
  edge.sync(pane);
  assert.equal(jump, false);
  limit = undefined;
  edge.sync(pane);
  assert.equal(jump, true);
});

test('manual movement at or away from the bottom exits the bounded reveal', () => {
  const pane = viewport();
  const edge = new LiveEdge(() => {});
  edge.inspect(pane, () => 150);
  edge.sync(pane);
  edge.navigate(pane, true);
  pane.height += 100;
  edge.sync(pane);
  assert.equal(pane.top, 200);
  edge.inspect(pane, () => 150);
  edge.sync(pane);
  edge.navigate(pane, false);
  pane.scrollTop = 50;
  pane.height += 100;
  edge.sync(pane);
  assert.equal(pane.top, 50);
});
