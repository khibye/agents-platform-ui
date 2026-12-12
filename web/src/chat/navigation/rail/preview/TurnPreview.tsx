import type { RefObject } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { useLocale } from '../../../../i18n';
import { ListTitle } from '../../../../ui/titles/list/ListTitle';
import type { IndexedTurn } from '../turn-index';
import { usePreviewPosition } from './use-preview-position';

interface PreviewProps {
  card: RefObject<HTMLDivElement | null>;
  closing: boolean;
  rail: RefObject<HTMLDivElement | null>;
  index: number;
  count: number;
  item: IndexedTurn;
  saved: boolean;
  onBookmark: () => void;
  onJump: () => void;
  onEnter: () => void;
}

export function TurnPreview({
  card,
  closing,
  rail,
  index,
  count,
  item,
  saved,
  onBookmark,
  onJump,
  onEnter,
}: PreviewProps) {
  const { t } = useLocale();
  usePreviewPosition(card, rail, index, count);
  return (
    <div ref={card} inert={closing} className="turnPreview" onPointerEnter={onEnter}>
      <div className="turnMeta">
        <small>{t('workspace:reader.position', { number: index + 1, total: count })}</small>
        <button
          type="button"
          aria-pressed={saved}
          onClick={onBookmark}
          aria-label={t(saved ? 'workspace:reader.removeBookmark' : 'workspace:reader.bookmark')}
        >
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <button type="button" className="turnPrompt" onClick={onJump}>
        <ListTitle title={item.prompt} />
        <ArrowUpRight size={14} />
      </button>
      {item.reply && <p dir="auto">{item.reply}</p>}
    </div>
  );
}
