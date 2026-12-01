import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { useThumbDrag } from './use-thumb-drag';
import { useScrollRange } from '../../scroll/use-scroll-range';

interface WritingScrollProps {
  writer: RefObject<HTMLTextAreaElement | null>;
  text: string;
  children: ReactNode;
}

export function WritingScroll({ writer, text, children }: WritingScrollProps) {
  const { fraction, position } = useScrollRange(writer, text);
  const track = useRef<HTMLDivElement>(null);
  const thumb = Math.max(0.1, fraction);
  const dragHandlers = useThumbDrag(writer, thumb);

  useLayoutEffect(() => {
    track.current?.style.setProperty('--thumb-position', `${(1 - thumb) * position * 100}%`);
    track.current?.style.setProperty('--thumb-height', `${thumb * 100}%`);
  }, [thumb, position]);

  return (
    <div className="writingSurface">
      {children}
      {fraction < 0.995 && (
        <div ref={track} className="scrollHit" aria-hidden="true" {...dragHandlers}>
          <i />
        </div>
      )}
    </div>
  );
}
