import { ChevronLeft, ChevronRight } from 'lucide-react';
import './agent-pager.css';

export const agentPageSize = 5;

export function AgentPager({ start, end, total, previousLabel, nextLabel, onPage, t }) {
  if (total <= agentPageSize) return null;

  return (
    <div className="agentPager">
      <span role="status">{t('pageRange', { start: start + 1, end, total })}</span>
      <div className="agentPagerControls">
        <button type="button" className="ico" aria-label={previousLabel}
          disabled={start === 0} onClick={() => onPage(start - agentPageSize)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <button type="button" className="ico" aria-label={nextLabel}
          disabled={end === total} onClick={() => onPage(end)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
