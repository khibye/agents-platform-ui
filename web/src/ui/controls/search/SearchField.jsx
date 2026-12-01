import { useRef } from 'react';
import { Search } from 'lucide-react';
import { SearchEditor } from './SearchEditor';

export function SearchField({ expanded, expand, close, label, ...input }) {
  const trigger = useRef(null);
  function restore() {
    close();
    requestAnimationFrame(() => trigger.current?.focus());
  }
  if (expanded) return <SearchEditor {...input} label={label} close={close} restore={restore} />;
  return (
    <button
      ref={trigger}
      type="button"
      className="searchTrigger"
      aria-label={label}
      data-hint={label}
      aria-expanded={false}
      onClick={expand}
    >
      <Search />
    </button>
  );
}
