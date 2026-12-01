interface Slot {
  id: string;
  top: number;
  bottom: number;
}

const enter = 8;
const returnBand = 4;

export class DragSlots {
  private index: number;
  private readonly origin: number;
  private readonly rows: Slot[];

  constructor(rows: Slot[], origin: number) {
    this.rows = rows;
    this.index = this.origin = origin;
  }

  target(delta: number) {
    while (this.index < this.rows.length - 1 && delta >= this.downwardBoundary()) this.index++;
    while (this.index > 0 && delta <= this.upwardBoundary()) this.index--;
    return this.rows[this.index].id;
  }

  private downwardBoundary() {
    if (this.index < this.origin) return this.boundaryAbove(this.index) + returnBand;
    return this.boundaryBelow(this.index + 1);
  }

  private upwardBoundary() {
    if (this.index > this.origin) return this.boundaryBelow(this.index) - returnBand;
    return this.boundaryAbove(this.index - 1);
  }

  private boundaryBelow(row: number) {
    return this.rows[row].top - this.rows[this.origin].bottom + enter;
  }

  private boundaryAbove(row: number) {
    return this.rows[row].bottom - this.rows[this.origin].top - enter;
  }
}
