import { useRef } from 'react';
import { useExitValue } from '../../motion/use-exit-value';
import { Search } from 'lucide-react';
import { SearchEditor } from './SearchEditor';

export function SearchField({ expanded, expand, close, label, ...input }) {
  const trigger = useRef(null);
  const field = useRef(null);
  const value = useExitValue(expanded ? input.value : null, field);
  function restore() {
    close();
    requestAnimationFrame(() => trigger.current?.focus());
  }
  const editor = value !== null && (
    <SearchEditor
      {...input}
      field={field}
      expanded={expanded}
      value={value}
      label={label}
      close={close}
      restore={restore}
    />
  );
  return (
    <>
      {editor}
      {!expanded && (
        <button
          ref={trigger}
          type="button"
          className="searchTrigger"
          aria-label={label}
          data-hint={label}
          aria-expanded={false}
          onClick={expand}
        >
          <Search aria-hidden="true" />
        </button>
      )}
    </>
  );
}
