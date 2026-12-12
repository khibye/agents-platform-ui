export function isAttending() {
  return document.visibilityState === 'visible' && document.hasFocus();
}

/** A focused app tab holds a shared lease; background delivery needs exclusivity. */
export class AttentionLease {
  constructor(scope) {
    this.key = `${scope}:attention`;
  }

  connect() {
    const update = () => {
      this.release?.();
      this.release = null;
      if (!isAttending() || !navigator.locks) return;
      let release;
      const held = new Promise(resolve => { release = resolve; });
      this.release = release;
      void navigator.locks.request(this.key, { mode: 'shared' }, async () => {
        if (this.release === release && isAttending()) await held;
      });
    };
    update();
    window.addEventListener('focus', update);
    window.addEventListener('blur', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      this.release?.();
      this.release = null;
      window.removeEventListener('focus', update);
      window.removeEventListener('blur', update);
      document.removeEventListener('visibilitychange', update);
    };
  }

  async whenAway(action) {
    if (isAttending()) return;
    if (!navigator.locks) return action();
    return navigator.locks.request(this.key, { ifAvailable: true }, lock => {
      if (lock && !isAttending()) return action();
    });
  }
}
