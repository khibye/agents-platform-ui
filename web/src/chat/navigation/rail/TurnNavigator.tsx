import { useMemo, useRef, type RefObject } from 'react';
import { useLocale } from '../../../i18n';
import { useRailInput } from './input/use-rail-input';
import { turnIndex, type ReaderChat } from './turn-index';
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
}

export function TurnNavigator({ chat, feed, mark, revision, onJump }: NavigatorProps) {
  const { t } = useLocale();
  const unresolved = t('workspace:reader.unresolved');
  const items = useMemo(() => turnIndex(chat.turns, unresolved), [chat.turns, unresolved]);
  const nav = useRef<HTMLElement>(null);
  const preview = usePreviewState(nav, revision);
  const reading = useReadingPosition(feed, chat.id, chat.turns.length);
  const { rail, reveal } = useMarkerScroll(reading.active, chat.id);
  const selected = preview.index ?? reading.active;
  const item = items[selected];
  function jump(index: number) {
    onJump();
    reading.jump(items[index].key, index);
    preview.close();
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
      {preview.index !== null && item && (
        <TurnPreview
          rail={rail}
          count={items.length}
          index={selected}
          item={item}
          saved={chat.bookmarks.includes(item.key)}
          onEnter={preview.cancelLeave}
          onBookmark={() => mark(item.key)}
          onJump={() => jump(selected)}
        />
      )}
    </nav>
  );
}
