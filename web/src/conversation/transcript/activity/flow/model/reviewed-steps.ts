import type { Receipt } from '../../../../../services/chat/schema/approval/receipt.ts';
import { activityPresentation, activitySteps } from './steps.ts';

/** Offsets refer to original progress records, before grouping or localization. */
export function reviewedSteps(
  lines: string[],
  live: boolean,
  receipts: Receipt[],
  legacyOutcome: Receipt['outcome'] | null = null,
) {
  const steps = [];
  let start = 0;
  for (const receipt of receipts) {
    steps.push(...activitySteps(lines.slice(start, receipt.at)));
    steps.push({ kind: 'decision', ...receipt });
    start = receipt.at;
  }
  const remaining = activityPresentation(lines.slice(start), live);
  return {
    status: remaining.status,
    steps: [...steps, ...remaining.steps],
    unpositionedOutcome: receipts.length ? null : legacyOutcome,
  };
}
