import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../../i18n';
import { useHint } from './interaction/use-hint';
import { useHintPosition } from './use-position';

export function Tooltips() {
  const panel = useRef(null);
  const { dir } = useLocale();
  const [hint, show] = useHint(panel);
  useHintPosition(panel, hint, dir, show);
  if (!hint) return null;
  return createPortal(
    <div
      ref={panel}
      className={hint.full ? 'appHint fullName' : 'appHint'}
      role="tooltip"
      dir="auto"
    >
      {hint.text}
    </div>,
    document.body,
  );
}
