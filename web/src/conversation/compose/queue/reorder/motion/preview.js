import { displacement } from './layout';
import { paintedOffset, translate } from './translate';

export class QueuePreview {
  constructor(grip, source) {
    this.list = grip.closest('.queue');
    this.rows = Array.from(this.list.children, (node) => ({
      node,
      top: node.offsetTop,
      height: node.offsetHeight,
    }));
    this.source = this.rows.findIndex(({ node }) => node.dataset.queueId === source);
    this.lifted = this.rows[this.source];
    this.lifted.node.dataset.lifted = '';
  }

  shift(target, pointerDelta) {
    const index = this.rows.findIndex(({ node }) => node.dataset.queueId === target);
    if (index < 0) return;
    if (index !== this.target || pointerDelta === undefined) {
      this.rows.forEach(({ node }, i) => {
        if (i !== this.source || pointerDelta === undefined)
          translate(node, displacement(this.rows, this.source, index, i), true);
      });
      this.target = index;
    }
    if (pointerDelta !== undefined) this.follow(pointerDelta);
  }

  follow(delta) {
    const first = this.rows[0].top;
    const last = this.rows.at(-1);
    const min = first - this.lifted.top;
    const max = last.top + last.height - this.lifted.height - this.lifted.top;
    translate(this.lifted.node, Math.max(min, Math.min(max, delta)), false);
  }

  finish() {
    delete this.lifted.node.dataset.lifted;
    for (const { node, top } of this.rows) {
      if (!node.isConnected) continue;
      const from = top + paintedOffset(node) - node.offsetTop;
      translate(node, 0, true, from);
    }
  }
}
