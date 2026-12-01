import test from 'node:test';
import assert from 'node:assert/strict';
import { parseResult, sourceLink } from '../../../src/services/chat/schema/result.ts';

test('validates and sorts final sections without rewriting text', () => {
  const section = (order) => ({ order, content: 'תוכן ' + order, evidences: [] });
  const raw = {
    sections: [section(3), section(1)],
    unresolved: [{ point: 'Mail', why_it_matters: 'Requires another agent' }],
  };
  assert.deepEqual(
    parseResult(raw).sections.map((s) => s.order),
    [1, 3],
  );
  assert.equal(raw.sections[0].order, 3);
  assert.throws(() =>
    parseResult({
      sections: [
        { ...section(1), evidences: [{ title: 'title', link: 'bad', confidence_score: 3 }] },
      ],
      unresolved: [],
    }),
  );
});
test('only approved http(s) evidence origins without credentials may open', () => {
  const origins = ['https://books.example'];
  for (const url of [
    'javascript:alert(1)',
    'https://books.example.evil/',
    'https://me:secret@books.example/',
    'invalid',
  ])
    assert.equal(sourceLink(url, origins), null);
  assert.equal(
    sourceLink('https://books.example/books/1', origins),
    'https://books.example/books/1',
  );
});
