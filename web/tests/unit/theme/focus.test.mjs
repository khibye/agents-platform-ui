import test from 'node:test';
import assert from 'node:assert/strict';
import { observeNavigationFocus } from '../../../src/ui/controls/focus/navigation.js';

function emit(target, type, values = {}) {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  target.dispatchEvent(event);
  assert.equal(event.defaultPrevented, false, 'Focus observation never intercepts user input');
}

test('composer focus is quiet except for Tab entry and releases all observers on unmount', () => {
  const document = new EventTarget();
  const form = Object.assign(new EventTarget(), { ownerDocument: document });
  const textarea = { matches: selector => selector === 'textarea' };
  const states = [];
  const close = observeNavigationFocus(form, state => states.push(state));
  const focus = () => emit(form, 'focusin', { target: textarea });
  focus();
  assert.equal(states.at(-1), false, 'Autofocus stays quiet');
  emit(document, 'keydown', { key: 'Tab' });
  focus();
  assert.equal(states.at(-1), true, 'Tab entry identifies keyboard navigation');
  emit(document, 'keyup', { key: 'Tab' });
  emit(document, 'keydown', { key: 'a' });
  assert.equal(states.at(-1), false, 'Typing clears the navigation ring');
  emit(document, 'keydown', { key: 'Tab', isComposing: true });
  focus();
  assert.equal(states.at(-1), false, 'Composition does not count as navigation');
  emit(document, 'keydown', { key: 'Tab', keyCode: 229 });
  focus();
  assert.equal(states.at(-1), false);
  emit(document, 'keydown', { key: 'Tab', shiftKey: true });
  focus();
  assert.equal(states.at(-1), true, 'Shift+Tab also identifies navigation');
  emit(document, 'pointerdown');
  assert.equal(states.at(-1), false, 'Pointer focus stays quiet');
  emit(document, 'keydown', { key: 'Tab' });
  emit(document, 'keyup', { key: 'Tab' });
  focus();
  assert.equal(states.at(-1), false, 'Later programmatic focus does not inherit an old Tab');
  const count = states.length;
  close();
  emit(document, 'keydown', { key: 'Tab' });
  focus();
  emit(form, 'focusout');
  emit(document, 'pointerdown');
  assert.equal(states.length, count, 'Every document and form listener is detached');
});
