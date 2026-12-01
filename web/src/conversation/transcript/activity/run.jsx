import { useId, useMemo } from 'react';
import { ResponseControls } from './controls/ResponseControls';
import { reviewedSteps } from './flow/model/reviewed-steps';

import { useLocale } from '../../../i18n';
import { liveMessage } from './status/message';
import { ActivityFlow } from './flow/ActivityFlow';
import { DisclosureRegion } from './disclosure/region';
import { useDisclosure } from './disclosure/use-disclosure';

const noReceipts = [];

export function RunActivity({ lines, live = false, decision, receipts = noReceipts, points = [] }) {
  const { t } = useLocale();
  const disclosure = useDisclosure();
  const regionId = useId();
  const { status, steps, unpositionedOutcome } = useMemo(
    () => reviewedSteps(lines, live, receipts, decision),
    [lines, live, receipts, decision],
  );
  const hasActivity = Boolean(steps.length || unpositionedOutcome);
  return (
    <>
      <ResponseControls
        hasActivity={hasActivity}
        rejected={receipts.some((entry) => entry.outcome === 'rejected') || unpositionedOutcome === 'rejected'}
        message={live ? liveMessage(status, t) : null}
        disclosure={disclosure}
        regionId={regionId}
        points={points}
      />
      {hasActivity && (
        <DisclosureRegion disclosure={disclosure} id={regionId}>
          <ActivityFlow steps={steps} unpositionedOutcome={unpositionedOutcome} />
        </DisclosureRegion>
      )}
    </>
  );
}
