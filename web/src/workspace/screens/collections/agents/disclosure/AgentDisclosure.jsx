import { useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useExitValue } from '../../../../../ui/motion/use-exit-value';

export function AgentDisclosure({ icon: Icon, title, detail, label, expanded, onExpandedChange, triggerRef, summary, children }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = expanded ?? internalOpen;
  const setOpen = onExpandedChange ?? setInternalOpen;
  const content = useId();
  const detailElement = useRef(null);
  const visibleDetail = useExitValue(detail || null, detailElement);
  return (
    <div className="agentSettings">
      <button ref={triggerRef} type="button" className="agentDisclosure" aria-expanded={open} aria-controls={content}
          aria-label={label} aria-describedby={detail ? `${content}-detail` : undefined} onClick={() => setOpen(!open)}>
          {Icon && <Icon aria-hidden="true" />}
          <span>{title}</span>
          {detail != null && <small ref={detailElement} className="agentDisclosureDetail" id={`${content}-detail`}
            data-visible={Boolean(detail)} aria-hidden={!detail || undefined}>{visibleDetail}</small>}
          <ChevronDown className="agentChevron" aria-hidden="true" />
      </button>
      {summary}
      <div className="agentReveal" data-open={open} id={content} inert={!open}>
        <div className="agentRevealClip">{children}</div>
      </div>
    </div>
  );
}
