import { CompletionLedger } from './ledger.js';
import { AttentionLease } from './attention.js';

export class DesktopCompletions {
  active = new Set();
  closed = false;

  constructor(scope, current, report) {
    this.scope = scope;
    this.current = current;
    this.report = report;
    this.ledger = new CompletionLedger(scope);
    this.attention = new AttentionLease(scope);
  }

  receive = async (event) => {
    try {
      if (!this.current().enabled() || this.closed) return;
      await this.ledger.claim(`${event.threadId}/${event.runId}`, () =>
        this.attention.whenAway(() => this.show(event)));
    } catch {
      if (!this.closed) this.report('storageUnavailable');
    }
  };

  show(event) {
    const settings = this.current();
    if (this.closed || !settings.enabled() || Notification.permission !== 'granted') return;
    let notification;
    try {
      notification = new Notification(settings.title(), {
        body: settings.body(event.agentId),
        tag: `${this.scope}/${event.threadId}/${event.runId}`,
      });
    } catch {
      this.report('enableFailed');
      return;
    }
    this.active.add(notification);
    notification.onclose = () => this.active.delete(notification);
    notification.onclick = () => {
      notification.close();
      if (this.closed) return;
      window.focus();
      this.current().select(event.threadId);
    };
    notification.onerror = () => { if (!this.closed) this.report('enableFailed'); };
  }

  close() {
    this.closed = true;
    for (const notification of this.active) notification.close();
    this.active.clear();
  }
}
