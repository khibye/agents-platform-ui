import { RunActivity } from '../activity/run';
import { AnswerContent } from './presentation/AnswerContent';
import { ResponseFrame } from './presentation/ResponseFrame';
import { RunFeedback } from './presentation/RunFeedback';

export function AssistantResponse({ message, run, agent, account, control }) {
  const activity = message ?? run;
  const streaming = run?.state === 'running';
  const awaitingAnswer = streaming && !run?.partial && !message;

  return (
    <ResponseFrame agent={agent} awaitingAnswer={awaitingAnswer} anchor={message?.key || (run ? run.runId + '-pending' : undefined)} stopped={run?.state === 'stopped' && !run?.stopRequested}>
      <RunActivity
        lines={activity?.progress ?? []}
        receipts={activity?.receipts}
        decision={message?.decision}
        points={message?.result?.unresolved}
        live={awaitingAnswer}
      />
      <AnswerContent message={message} partial={run?.partial} streaming={streaming} />
      <RunFeedback run={run} account={account} control={control} />
    </ResponseFrame>
  );
}
