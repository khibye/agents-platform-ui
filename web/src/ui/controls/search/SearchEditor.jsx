import { useLayoutEffect, useRef } from 'react';
import { useOutsideClick } from './use-outside-click';
import { Search, X } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function SearchEditor({ value, onChange, label, close, restore }) {
  const field = useRef(null),
    input = useRef(null);
  const { t } = useLocale();
  useLayoutEffect(() => input.current?.focus(), []);
  useOutsideClick(field, close);
  return (
    <div ref={field} className="localSearch">
      <Search />
      <input
        ref={input}
        type="text"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') restore();
        }}
      />
      <button
        aria-label={t('workspace:home.closeSearch')}
        onClick={(event) => (event.detail === 0 ? restore() : close())}
      >
        <X />
      </button>
    </div>
  );
}

