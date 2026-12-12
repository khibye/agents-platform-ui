import { useLayoutEffect, useRef } from 'react';
import { useOutsideClick } from './use-outside-click';
import { Search, X } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function SearchEditor({ field, expanded, value, onChange, label, close, restore }) {
  const input = useRef(null);
  const { t } = useLocale();
  useLayoutEffect(() => {
    if (expanded) input.current?.focus();
  }, [expanded]);
  useOutsideClick(field, expanded ? close : null);
  return (
    <div ref={field} inert={!expanded} className="localSearch">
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
