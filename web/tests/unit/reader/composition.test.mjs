import { test } from 'node:test';
import assert from 'node:assert/strict';
import { composerKeyboard } from '../../../src/conversation/compose/input/keyboard.js';

test('IME commit does not submit even when compositionend precedes keydown', () => {
  const keyboard = composerKeyboard({ input: assert.fail, cancel: assert.fail, editing: false });
  keyboard({
    key: 'Enter',
    nativeEvent: { isComposing: false, keyCode: 229 },
    preventDefault: assert.fail,
    currentTarget: { form: { requestSubmit: assert.fail } },
  });
});
test('IME Escape is reserved for the composition session while editing a queued prompt', () => {
  const keyboard = composerKeyboard({ input: assert.fail, cancel: assert.fail, editing: true });
  keyboard({ key: 'Escape', nativeEvent: { isComposing: true }, preventDefault: assert.fail });
});
