import React from 'react';
import { ArrowUp, CornerDownLeft, Navigation, Play, Square } from 'lucide-react';
function RunControl({ chat, control, t }) {
  const busy = chat.state === 'running';
  let label = t('chat:run.continue');
  if (busy) label = t('chat:run.stop');
  if (chat.stopRequested && busy) label = t('chat:run.stopping');
  return (
    <button
      type="button"
      className="runIcon"
      disabled={busy && chat.stopRequested}
      data-hint={label}
      aria-label={label}
      onClick={() => control({ action: busy ? 'stop' : 'continue' })}
    >
      {busy ? <Square /> : <Play />}
    </button>
  );
}
export function Delivery({ chat, steer, control, text, editing, t }) {
  const busy = chat.state === 'running',
    hasControl = ['running', 'stopped', 'failed'].includes(chat.state);
  const canSteer = chat.state === 'stopped' && text.trim() && !editing;
  const steerLabel = t('chat:run.steerAndContinue');
  return (
    <div className="delivery">
      {canSteer && (
        <button
          type="button"
          className="draftSteer"
          onClick={steer}
          data-hint={steerLabel}
          aria-label={steerLabel}
        >
          <Navigation />
        </button>
      )}
      {hasControl && <RunControl chat={chat} control={control} t={t} />}
      {(!hasControl || text.trim()) && (
        <button className="sendIcon" disabled={!text.trim()} aria-label={t('chat:composer.send')}>
          {busy ? <CornerDownLeft /> : <ArrowUp />}
        </button>
      )}
    </div>
  );
}
