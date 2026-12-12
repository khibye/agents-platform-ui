const jumpThreshold = 40;

function distanceToLatest(pane: HTMLElement) {
  return pane.scrollHeight - pane.clientHeight - pane.scrollTop;
}

/** Track reading intent separately from the scroll range created by a disclosure. */
export class LiveEdge {
  following = true;
  followSend?: () => void;
  private revealLimit?: () => number | undefined;
  private revealAtBottom = false;
  private previousTop = 0;
  private inspectingLatest = false;
  private readonly showJump: (visible: boolean) => void;

  constructor(showJump: (visible: boolean) => void) {
    this.showJump = showJump;
  }

  detach = () => {
    this.revealLimit = undefined;
    this.following = false;
    this.inspectingLatest = false;
  };

  attach = () => {
    this.revealLimit = undefined;
    this.following = true;
    this.inspectingLatest = false;
  };

  inspect(pane: HTMLElement, limit?: () => number | undefined) {
    this.revealLimit = limit;
    this.revealAtBottom = distanceToLatest(pane) <= 2;
    if (limit || distanceToLatest(pane) <= jumpThreshold) this.inspectingLatest = true;
    this.following = false;
  }

  navigate(pane: HTMLElement, towardLatest: boolean) {
    if (!towardLatest) this.detach();
    else if (this.revealLimit) {
      if (distanceToLatest(pane) <= 2) this.attach();
      else this.detach();
    }
  }

  receivedContent() {
    this.inspectingLatest = false;
  }

  sync(pane: HTMLElement) {
    const limit = this.revealLimit?.();
    if (limit !== undefined) {
      pane.scrollTop = Math.min(pane.scrollHeight - pane.clientHeight, limit);
      this.revealAtBottom = distanceToLatest(pane) <= 2;
    } else {
      if (this.revealLimit) {
        this.revealLimit = undefined;
        this.following = this.revealAtBottom;
        this.inspectingLatest = false;
      }
      if (this.following && distanceToLatest(pane) > 1) {
        if (this.followSend) this.followSend();
        else pane.scrollTop = pane.scrollHeight;
      }
    }
    this.update(pane);
  }

  observe(pane: HTMLElement) {
    const gap = distanceToLatest(pane);
    // Programmatic reveal frames record their position in sync(). A different
    // position can come from a native scrollbar or assistive scrolling.
    if (this.revealLimit && Math.abs(pane.scrollTop - this.previousTop) > 1)
      this.navigate(pane, pane.scrollTop > this.previousTop);
    if (gap <= 2 && !this.revealLimit) this.following = true;
    else if (pane.scrollTop < this.previousTop - 1) this.detach();
    this.update(pane);
  }

  private update(pane: HTMLElement) {
    this.previousTop = pane.scrollTop;
    pane.style.setProperty('--top-fade', Math.min(18, Math.max(0, pane.scrollTop)) + 'px');
    this.showJump(
      !this.following && !this.inspectingLatest && distanceToLatest(pane) > jumpThreshold,
    );
  }
}
