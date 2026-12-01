import { hintTarget } from '../target';

export function observeKeyboard(delay, options) {
  document.addEventListener(
    'focusin',
    (event) => {
      const candidate = hintTarget(event.target);
      if (candidate?.button.matches(':focus-visible')) delay.enter(candidate, 80);
      else delay.leave();
    },
    options,
  );
  document.addEventListener(
    'focusout',
    (event) => {
      if (!hintTarget(event.relatedTarget)) delay.dismiss();
    },
    options,
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (['Escape', 'Enter', ' '].includes(event.key)) delay.dismiss();
    },
    options,
  );
}
