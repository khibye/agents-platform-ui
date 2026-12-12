import { useMemo, useRef, type RefObject } from 'react';
import { useExitValue } from '../../../ui/motion/use-exit-value';
import { useLocale } from '../../../i18n';
import { useRailInput } from './input/use-rail-input';
import { readerIndex, type ReaderChat } from './turn-index';
import { MarkerList } from './markers/MarkerList';
import { useMarkerScroll } from './markers/use-marker-scroll';
import { useReadingPosition } from './markers/use-reading-position';
import { TurnPreview } from './preview/TurnPreview';
import { usePreviewState } from './preview/use-preview-state';

interface NavigatorProps {
  chat: ReaderChat;
  revision: number;
  onJump: () => void;
  feed: RefObject<HTMLElement | null>;
  mark: (key: string) => void;
  ensure?: (key: string) => Promise<boolean>;
}

export function TurnNavigator({ chat, feed, mark, revision, onJump, ensure }: NavigatorProps) {
  const { t } = useLocale();
  const unresolved = t('workspace:reader.unresolved');
  const items = useMemo(
    () => readerIndex(chat, unresolved),
    [chat.turns, chat.messageIndex, unresolved],
  );
  const nav = useRef<HTMLElement>(null);
  const preview = usePreviewState(nav, revision);
  const reading = useReadingPosition(feed, chat.id, revision, items);
  const { rail, reveal } = useMarkerScroll(chat.id, items.length >= 2);
  const selected = preview.index ?? reading.active;
  const card = useRef<HTMLDivElement>(null);
  const shown = useExitValue(preview.index, card);
  const item = shown === null ? null : items[shown];
  function jump(index: number) {
    onJump();
    preview.close();
    reading.jump(index, ensure);
  }

  const input = useRailInput(preview, reading.active, items.length, reveal, jump);
  if (items.length < 2) return null;
  return (
    <nav
      ref={nav}
      className="turnNav"
      aria-label={t('workspace:reader.label')}
      {...input.navigation}
    >
      <MarkerList
        items={items}
        rail={rail}
        active={reading.active}
        selected={selected}
        tabStop={input.tabStop}
        bookmarks={chat.bookmarks}
        inspect={preview.inspect}
        {...input.markers}
      />
      {shown !== null && item && (
        <TurnPreview
          rail={rail}
          count={items.length}
          card={card}
          closing={preview.index === null}
          index={shown}
          item={item}
          saved={chat.bookmarks.includes(item.key)}
          onEnter={preview.cancelLeave}
          onBookmark={() => mark(item.key)}
          onJump={() => jump(shown)}
        />
      )}
    </nav>
  );
}
