import { hintTarget } from '../target';

export function observePointer(panel, delay, options) {
  function inspect(event) {
    if (panel.current?.contains(event.target)) return delay.keep();
    if (event.buttons || event.pointerType === 'touch') return;
    const candidate = hintTarget(event.target);
    if (candidate) delay.enter(candidate, candidate.full ? 700 : 400);
    else delay.leave();
  }
  document.addEventListener('pointerover', inspect, options);
  document.addEventListener('gotpointercapture', () => delay.dismiss(), options);
  document.addEventListener(
    'pointerout',
    (event) => {
      if (!event.relatedTarget) delay.dismiss();
    },
    options,
  );
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!panel.current?.contains(event.target)) delay.dismiss();
    },
    options,
  );
}
