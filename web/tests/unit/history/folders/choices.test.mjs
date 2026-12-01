import assert from 'node:assert/strict';
import test from 'node:test';
import { folderChoices } from '../../../../src/conversation/folders/paths/folder-choices.js';

test('folder destinations include the full path and sort within each parent', () => {
  const folders = [
    { id: 'b', name: 'Research', parentId: 'z' },
    { id: 'a', name: 'Research', parentId: 'p' },
    { id: 'p', name: 'Projects', parentId: null },
    { id: 'z', name: 'Work', parentId: null },
  ];
  assert.deepEqual(folderChoices(folders, 'en'), [
    { id: 'p', label: 'Projects' },
    { id: 'a', label: 'Projects / Research' },
    { id: 'z', label: 'Work' },
    { id: 'b', label: 'Work / Research' },
  ]);
});
