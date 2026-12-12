const cards = ":is(.modeChoices, .destinations) > button";
const spotlightButtons = cards;
const unavailable = ':disabled, [aria-disabled="true"], [data-state="open"]';

function findButton(element, selector) {
  const button = element.closest(selector);
  return button && !button.matches(unavailable) ? button : null;
}

function moveSpotlight(button, bounds, x, y) {
  button.style.setProperty(
    "--spotlight-center",
    `${x - bounds.left}px ${y - bounds.top}px`,
  );
}

export class PointerFeedback {
  #motion = window.matchMedia(
    "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  #forcedColors = window.matchMedia("(forced-colors: active)");
  #listeners = new AbortController();
  #frame = 0;
  #pointer = null;
  #spotlight = null;

  connect() {
    const passive = { signal: this.#listeners.signal, passive: true };
    const capture = { ...passive, capture: true };
    document.addEventListener("pointermove", this.#onMove, passive);
    document.addEventListener("pointerout", this.#onOut, passive);
    document.addEventListener("pointerdown", this.#reset, capture);
    document.addEventListener("pointercancel", this.#reset, passive);
    document.addEventListener("scroll", this.#reset, capture);
    window.addEventListener("blur", this.#reset, passive);
    this.#motion.addEventListener("change", this.#reset, passive);
    this.#forcedColors.addEventListener("change", this.#reset, passive);

    return () => {
      this.#listeners.abort();
      this.#reset();
    };
  }

  #updateSpotlight(next) {
    if (this.#spotlight !== next)
      this.#spotlight?.style.removeProperty("--spotlight-center");
    this.#spotlight = next;
  }

  #reset = () => {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#pointer = null;
    this.#updateSpotlight(null);
  };

  #render = () => {
    this.#frame = 0;
    const { target, clientX, clientY } = this.#pointer;
    this.#pointer = null;
    if (!target.isConnected) return this.#reset();

    const spotlight = findButton(target, spotlightButtons);
    this.#updateSpotlight(spotlight);
    const spotlightBounds = spotlight?.getBoundingClientRect();
    if (spotlight) moveSpotlight(spotlight, spotlightBounds, clientX, clientY);
  };

  #onMove = (event) => {
    if (!this.#motion.matches || this.#forcedColors.matches) return;
    if (
      event.pointerType !== "mouse" ||
      event.buttons ||
      !(event.target instanceof Element)
    ) {
      this.#reset();
      return;
    }
    this.#pointer = event;
    this.#frame ||= requestAnimationFrame(this.#render);
  };

  #onOut = (event) => {
    const hovered = this.#spotlight || this.#pointer?.target;
    const related = event.relatedTarget;
    if (hovered && !(related instanceof Node && hovered.contains(related))) {
      this.#reset();
    }
  };
}
