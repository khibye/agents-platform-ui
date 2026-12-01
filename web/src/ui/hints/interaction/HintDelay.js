/** A short exit delay lets a reader move from an overflowing title into its full text. */
export class HintDelay {
  constructor(present) {
    this.present = present;
  }

  keep() {
    clearTimeout(this.exit);
  }

  enter(candidate, delay) {
    this.keep();
    if (this.target === candidate.button) return;
    clearTimeout(this.entry);
    this.target = candidate.button;
    this.entry = setTimeout(() => this.present(candidate), delay);
  }

  leave() {
    this.keep();
    this.exit = setTimeout(() => this.dismiss(), 120);
  }

  dismiss() {
    this.dispose();
    this.present(null);
  }

  dispose() {
    clearTimeout(this.entry);
    clearTimeout(this.exit);
    this.target = null;
  }
}
