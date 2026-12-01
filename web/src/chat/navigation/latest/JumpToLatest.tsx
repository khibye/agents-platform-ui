import type { RefObject } from 'react';
import { ArrowDown } from 'lucide-react';
import { useLocale } from '../../../i18n';
import { scrollBehavior } from '../../scroll/metrics';

interface Props {
  feed: RefObject<HTMLElement | null>;
  onJump: () => void;
}

export function JumpToLatest({ feed, onJump }: Props) {
  const { t } = useLocale();
  function jump() {
    const pane = feed.current;
    if (!pane) return;
    onJump();
    pane.focus({ preventScroll: true });
    pane.scrollTo({ top: pane.scrollHeight, behavior: scrollBehavior() });
  }
  const label = t('workspace:reader.jump');
  return (
    <button
      type="button"
      className="jumpToLatest"
      aria-label={label}
      data-hint={label}
      onClick={jump}
    >
      <ArrowDown size={17} aria-hidden="true" />
    </button>
  );
}
