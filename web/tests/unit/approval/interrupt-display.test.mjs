import test from 'node:test';
import assert from 'node:assert/strict';
import { parseInterrupt } from '../../../src/services/chat/schema/interrupt.ts';

const pending = (display) => ({
  id: 'review', revision: 1,
  action_requests: [{ name: 'reserve_book', args: { book_id: 'piranesi', branch_id: 'west', quantity: 1 },
    description: "Tool execution requires approval Tool: reserve_book Args: {'quantity': 1}", display }],
});

test('saved native approvals get readable primitive fields and titles', () => {
  const action = parseInterrupt(pending()).actions[0];
  assert.equal(action.title, 'Reserve book');
  assert.equal(action.description, '');
  assert.deepEqual(action.fields.map(({ key, label }) => ({ key, label })), [
    { key: 'book_id', label: 'Book' }, { key: 'branch_id', label: 'Branch' },
    { key: 'quantity', label: 'Quantity' },
  ]);
  assert.equal(action.fields[2].kind, 'integer');
  assert.equal(action.args.book_id, 'piranesi');
});

test('declared schemas limit edits while summaries retain every argument', () => {
  const action = parseInterrupt(pending({title: 'Reserve copies',
    fields: [{key: 'quantity',kind: 'integer',label: 'Copies',min: 1,max: 3}]})).actions[0];
  const quantity = action.fields.find((field) => field.key === 'quantity');
  assert.equal(quantity.max, 3);
  assert.equal(quantity.label, 'Copies');
  assert.deepEqual(action.fields.map((field) => field.key), ['quantity']);
  assert.deepEqual(action.details, [
    { key: 'book_id', label: 'Book', value: 'piranesi' },
    { key: 'branch_id', label: 'Branch', value: 'west' },
    { key: 'quantity', label: 'Copies', value: 1 },
  ]);
});
