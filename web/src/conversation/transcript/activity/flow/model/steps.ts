import { isWaitingNotice } from '../../status/message.ts';

interface Step {
  kind: 'note' | 'tool';
  value: string;
  count: number;
}

const toolNotice = /^(?:Using the bookstore tool |משתמש בכלי של חנות הספרים: )([\w-]+)\.$/u;

function* groupCalls(lines: readonly string[]): Generator<Step> {
  let pending: Step | undefined;
  for (const line of lines) {
    const tool = toolNotice.exec(line)?.[1];
    if (tool && pending?.kind === 'tool' && pending.value === tool) {
      pending = { ...pending, count: pending.count + 1 };
      continue;
    }
    if (pending) yield pending;
    pending = { kind: tool ? 'tool' : 'note', value: tool ?? line, count: 1 };
  }
  if (pending) yield pending;
}

export function activitySteps(lines: readonly string[]): Step[] {
  const specific = lines.filter((line) => line.trim() && !isWaitingNotice(line));
  return Array.from(groupCalls(specific));
}

export function activityPresentation(lines: readonly string[], live: boolean) {
  const reported = lines.filter((line) => line.trim());
  const status = live ? reported.at(-1) ?? '' : '';
  return {
    status,
    steps: activitySteps(status ? reported.slice(0, -1) : reported),
  };
}
