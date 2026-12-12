import { Component } from 'react';

// React takes the snapshot before it moves keyed DOM nodes, including any
// partially painted travel from an interrupted reorder.
export class ReorderRows extends Component {
  rows = new Map();
  animations = new Map();

  getSnapshotBeforeUpdate(previous) {
    const oldIds = previous.items.map(item => item.id);
    const newIds = this.props.items.map(item => item.id);
    if (oldIds.length === newIds.length && oldIds.every((id, index) => id === newIds[index])) return null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    return new Map(Array.from(this.rows, ([id, row]) => [id, row.getBoundingClientRect().top]));
  }

  componentDidUpdate(previous, state, snapshot) {
    if (!snapshot) return;
    this.stop();
    const moves = Array.from(this.rows, ([id, row]) => ({
      row,
      distance: snapshot.has(id) ? snapshot.get(id) - row.getBoundingClientRect().top : 0,
    }));
    for (const { row, distance } of moves) {
      if (Math.abs(distance) < 1) continue;
      const motion = row.animate(
        [{ translate: '0 ' + distance + 'px' }, { translate: '0 0' }],
        { duration: 180, easing: 'cubic-bezier(.2,.7,.25,1)' },
      );
      this.animations.set(row, motion);
      motion.onfinish = () => this.animations.delete(row);
    }
  }

  stop = () => {
    for (const motion of this.animations.values()) motion.cancel();
    this.animations.clear();
  };

  componentDidMount() {
    this.preference = matchMedia('(prefers-reduced-motion: reduce)');
    this.preference.addEventListener('change', this.stop);
  }

  componentWillUnmount() {
    this.preference.removeEventListener('change', this.stop);
    this.stop();
  }

  render() {
    return this.props.items.map(item => this.props.children(item, node => {
      if (node) this.rows.set(item.id, node);
      else this.rows.delete(item.id);
    }));
  }
}
