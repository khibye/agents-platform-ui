const held = 'data-reading-activity';
const inset = '--activity-reading-inset';

/** Preserve a short transcript's leading space while its disclosure expands. */
export class ActivityAlignment {
  constructor(private readonly pane: HTMLElement) {}

  get active() {
    return this.pane.hasAttribute(held);
  }

  hold(button: Element) {
    if (this.active) return;
    const top = button.getBoundingClientRect().top;
    const padding = parseFloat(getComputedStyle(this.pane).paddingBlockStart);
    this.pane.style.setProperty(inset, padding + 'px');
    this.pane.setAttribute(held, '');
    const slack = Math.max(0, top - button.getBoundingClientRect().top);
    this.pane.style.setProperty(inset, padding + slack + 'px');
  }

  release() {
    this.pane.removeAttribute(held);
    this.pane.style.removeProperty(inset);
  }
}
