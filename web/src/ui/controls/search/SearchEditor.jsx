import { useLayoutEffect, useRef } from 'react';
import { useOutsideClick } from './use-outside-click';
import { Search, X } from 'lucide-react';
import { useLocale } from '../../../i18n';

export function SearchEditor({ field, expanded, value, onChange, label, placeholder = label, closeLabel, close, restore, insideSelector }) {
  const input = useRef(null);
  const { t } = useLocale();
  useLayoutEffect(() => {
    if (expanded) input.current?.focus();
  }, [expanded]);
  useOutsideClick(field, expanded ? close : null, insideSelector);
  return (
    <div ref={field} inert={!expanded} className="localSearch">
      <Search aria-hidden="true" />
      <input
        ref={input}
        type="text"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') restore();
        }}
      />
      <button
        type="button"
        className="searchClose"
        aria-label={closeLabel ?? t('workspace:home.closeSearch')}
        onClick={(event) => (event.detail === 0 ? restore() : close())}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
