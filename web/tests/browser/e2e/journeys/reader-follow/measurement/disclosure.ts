import type { Locator } from "@playwright/test";

export async function measureDisclosure(button: Locator, reverse = false) {
  return button.evaluate(async (control: HTMLButtonElement, interrupt) => {
    const answer = control
      .closest(".assistantResponse")!
      .querySelector(".answer")!;
    const start = performance.now();
    const header = document.querySelector(".pinnedChatTitle")!;
    const dock = document.querySelector(".dock")!;
    const measure = () => ({
      button: control.getBoundingClientRect().y,
      bottomGap:
        dock.getBoundingClientRect().top -
        control.closest(".assistantResponse")!.getBoundingClientRect().bottom,
      answer: answer.getBoundingClientRect().y,
      header: header.getBoundingClientRect().y,
      dock: dock.getBoundingClientRect().y,
      jump: Boolean(document.querySelector(".jumpToLatest")),
    });
    const frames = [measure()];
    control.click();
    let reversed = false;
    while (performance.now() - start < 650) {
      await new Promise(requestAnimationFrame);
      frames.push(measure());
      if (interrupt && !reversed && performance.now() - start > 80) {
        control.click();
        reversed = true;
      }
    }
    return frames;
  }, reverse);
}
