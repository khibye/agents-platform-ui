import { useLocale } from '../../../../i18n';
import { ToolDecisionReceipt } from '../ToolDecisionReceipt';
import { ActivityStep } from './presentation/Step';
import './presentation/flow.css';

export function ActivityFlow({ steps, unpositionedOutcome }) {
  const { t } = useLocale();
  return (
    <div className="activityFlow">
      {steps.length > 0 && (
        <ol className="timeline">
          {steps.map((step, index) => (
            step.kind === 'decision' ? (
              <li key={index}>
                <ToolDecisionReceipt decision={step.outcome} tool={step.tool} />
              </li>
            ) : <ActivityStep key={index} step={step} />
          ))}
        </ol>
      )}
      {unpositionedOutcome && (
        <aside className="reviewSummary">
          <small>{t('chat:approval.savedReview')}</small>
          <ToolDecisionReceipt decision={unpositionedOutcome} />
        </aside>
      )}
    </div>
  );
}
