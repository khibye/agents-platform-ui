/** Serialize completion receipts across tabs, retaining no answer text. */
export class CompletionLedger {
  constructor(scope) {
    this.key = `${scope}:delivered`;
  }

  async claim(id, deliver) {
    const attempt = async () => {
      const saved = readReceipts(this.key);
      const seen = Array.isArray(saved) ? saved.filter(item => typeof item === 'string') : [];
      if (seen.includes(id)) return;
      await deliver();
      localStorage.setItem(this.key, JSON.stringify([...seen, id].slice(-128)));
    };
    if (navigator.locks) return navigator.locks.request(this.key, attempt);
    return attempt();
  }
}

function readReceipts(key) {
  const raw = localStorage.getItem(key);
  try {
    return JSON.parse(raw || '[]');
  } catch {
    return []; // Corrupt receipts must not disable future delivery.
  }
}
