import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../../i18n';
import { useExitValue } from '../motion/use-exit-value';
import { useHint } from './interaction/use-hint';
import { useHintPosition } from './use-position';

export function Tooltips() {
  const panel = useRef(null);
  const { dir } = useLocale();
  const [hint, show] = useHint(panel);
  useHintPosition(panel, hint, dir, show);
  const visible = useExitValue(hint, panel);
  if (!visible) return null;
  return createPortal(
    <div
      ref={panel}
      inert={!hint}
      className={visible.full ? 'appHint fullName' : 'appHint'}
      role="tooltip"
      dir="auto"
    >
      {visible.text}
    </div>,
    document.body,
  );
}
