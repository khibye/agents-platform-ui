import { useRef } from 'react';
import { useTitleTravel } from './use-title-travel';

export function ListTitle({ title }) {
  const viewport = useRef(null);
  const content = useRef(null);
  useTitleTravel(viewport, content, title);
  return (
    <span className="listTitle" dir="auto" ref={viewport}>
      <span ref={content}>{title}</span>
    </span>
  );
}
