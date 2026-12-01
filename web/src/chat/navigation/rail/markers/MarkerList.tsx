import type { RefObject, PointerEvent } from 'react';
import { useLocale } from '../../../../i18n';
import type { IndexedTurn } from '../turn-index';

interface MarkerProps {
  items: IndexedTurn[];
  rail: RefObject<HTMLDivElement | null>;
  active: number;
  selected: number;
  tabStop: number;
  bookmarks: string[];
  inspect: (index: number) => void;
  activate: (index: number, keyboard: boolean) => void;
  pointerMove: (event: PointerEvent<HTMLButtonElement>, index: number) => void;
}

export function MarkerList({
  items,
  rail,
  active,
  selected,
  tabStop,
  bookmarks,
  inspect,
  activate,
  pointerMove,
}: MarkerProps) {
  const { t } = useLocale();
  return (
    <div ref={rail} className="turnMarks">
      {items.map((item, index) => (
        <button
          type="button"
          key={item.key}
          aria-current={active === index ? 'location' : undefined}
          aria-label={`${t('workspace:reader.number', { number: index + 1 })} · ${item.prompt}`}
          tabIndex={tabStop === index ? 0 : -1}
          className={selected === index ? 'highlighted' : ''}
          onFocus={() => inspect(index)}
          onPointerMove={(event) => pointerMove(event, index)}
          onClick={(event) => activate(index, event.detail === 0)}
        >
          <i data-distance={Math.min(4, Math.abs(index - selected))} />
          {bookmarks.includes(item.key) && <b />}
        </button>
      ))}
    </div>
  );
}
