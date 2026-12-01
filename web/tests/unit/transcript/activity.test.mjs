import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activitySteps,
  activityPresentation,
} from '../../../src/conversation/transcript/activity/flow/model/steps.ts';

const thinking = 'Working on your request.';
const call = (tool) => 'Using the bookstore tool ' + tool + '.';

test('activity groups adjacent tool calls across routine thinking notices and retains chronology', () => {
  assert.deepEqual(
    activitySteps([
      thinking,
      call('get_inventory'),
      thinking,
      call('get_inventory'),
      'Waiting for the West branch',
      call('get_inventory'),
    ]),
    [
      { kind: 'tool', value: 'get_inventory', count: 2 },
      { kind: 'note', value: 'Waiting for the West branch', count: 1 },
      { kind: 'tool', value: 'get_inventory', count: 1 },
    ],
  );
});

test('Hebrew notices and unfamiliar source messages retain their meaning', () => {
  assert.deepEqual(
    activitySteps([
      'הבקשה שלך בטיפול.',
      'משתמש בכלי של חנות הספרים: new_lookup.',
      'Using the bookstore tool example. This is a quoted message.',
    ]),
    [
      { kind: 'tool', value: 'new_lookup', count: 1 },
      {
        kind: 'note',
        value: 'Using the bookstore tool example. This is a quoted message.',
        count: 1,
      },
    ],
  );
  assert.deepEqual(activitySteps([thinking, thinking]), []);
  assert.deepEqual(activitySteps([]), []);
});

test('live status stays separate from inspectable activity', () => {
  assert.deepEqual(activityPresentation([thinking, thinking], true), {
    status: thinking,
    steps: [],
  });
  assert.deepEqual(activityPresentation([thinking, call('get_book'), thinking], true), {
    status: thinking,
    steps: [{ kind: 'tool', value: 'get_book', count: 1 }],
  });
  assert.deepEqual(activityPresentation(['Checking stock', 'Preparing findings'], true), {
    status: 'Preparing findings',
    steps: [{ kind: 'note', value: 'Checking stock', count: 1 }],
  });
  assert.deepEqual(activityPresentation([thinking], false), { status: '', steps: [] });
});

test('decision receipts keep their position between identical calls, including during continuation', async () => {
  const { reviewedSteps } = await import('../../../src/conversation/transcript/activity/flow/model/reviewed-steps.ts');
  const receipt = { at: 1, outcome: 'rejected', tool: 'reserve_book' };
  const lines = [call('get_inventory'), call('get_inventory'), thinking];
  const result = reviewedSteps(lines, true, [receipt]);
  assert.equal(result.status, thinking);
  assert.deepEqual(result.steps.map(step => step.kind), ['tool', 'decision', 'tool']);
  assert.deepEqual(result.steps[1], { kind: 'decision', ...receipt });
  assert.deepEqual(reviewedSteps(lines.slice(0, 1), true, [receipt]).steps, result.steps.slice(0, 2));
});

test('older answers without a decision offset keep the review outcome outside the ordered steps', async () => {
  const { reviewedSteps } = await import('../../../src/conversation/transcript/activity/flow/model/reviewed-steps.ts');
  const lines = [call('search_books'), call('reserve_book'), call('get_inventory')];
  const result = reviewedSteps(lines, false, [], 'rejected');
  assert.equal(result.unpositionedOutcome, 'rejected');
  assert.deepEqual(result.steps, activitySteps(lines));

  const receipt = { at: 2, outcome: 'rejected', tool: 'reserve_book' };
  const recovered = reviewedSteps(lines, false, [receipt], 'rejected');
  assert.equal(recovered.unpositionedOutcome, null);
  assert.deepEqual(recovered.steps.map(step => step.kind), ['tool', 'tool', 'decision', 'tool']);
});
