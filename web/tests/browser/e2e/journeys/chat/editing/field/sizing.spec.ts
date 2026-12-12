import { expect, test } from "../../../../../../coverage/fixture";
import { documentKeys, openEditorThread } from "../fixture";

for (const language of ["en", "he"]) {
  for (const reduced of [false, true]) {
    test(`${language} inline editing expands from the same line without short-draft scrollbars (reduced=${reduced})`, async ({
      page,
    }) => {
      await openEditorThread(page, language);
      await page.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      await page.locator(".messageEditButton").click();
      const field = page.locator(".messageEditorField");
      const writer = field.locator("textarea");
      const line = language === "he" ? "שורה קצרה" : "Short line";
      await page.locator(".messageEditActions").evaluate(async (details) => {
        await Promise.all(
          details.getAnimations().map((animation) => animation.finished),
        );
      });
      const first = (await field.boundingBox())!;
      const capture = await writer.evaluateHandle((element) => {
        const input = element as HTMLTextAreaElement;
        const frame = input.parentElement!;
        const actions = input
          .closest("form")!
          .querySelector(".messageEditActions")!;
        function sample() {
          const rect = frame.getBoundingClientRect();
          return {
            height: rect.height,
            top: rect.top,
            actionOffset:
              actions.getBoundingClientRect().y -
              input
                .closest(".userMessage")!
                .querySelector(".messageCancelButton")!
                .getBoundingClientRect().y,
            scroll: input.scrollHeight - input.clientHeight,
            track: !!frame.parentElement!.querySelector(".overlayScrollbar"),
          };
        }
        async function afterInput() {
          const frames = [];
          for (let i = 0; i < 20; i++) {
            await new Promise<void>((resolve) =>
              requestAnimationFrame(() => setTimeout(resolve, 0)),
            );
            frames.push(sample());
          }
          return frames;
        }
        const samples = new Promise<Awaited<ReturnType<typeof afterInput>>>(
          (resolve) =>
            input.addEventListener("input", () => resolve(afterInput()), {
              once: true,
            }),
        );
        return { samples };
      });
      await writer.fill([line, line, "", line].join("\n"));
      const samples = await capture.evaluate((result) => result.samples);
      await capture.dispose();
      const settled = samples.at(-1)!.height;
      expect(settled).toBeGreaterThan(first.height * 3.8);
      expect(
        samples.some(
          ({ height }) => height > first.height + 1 && height < settled - 1,
        ),
      ).toBe(!reduced);
      for (const frame of samples) {
        expect(frame.top).toBeLessThanOrEqual(first.y + 1);
        expect(Math.abs(frame.actionOffset)).toBeLessThanOrEqual(1);
        expect(frame.scroll).toBeLessThanOrEqual(1);
        expect(frame.track).toBe(false);
      }
      const last = samples.at(-1)!;
      expect(
        Math.abs(last.top + last.height - first.y - first.height),
      ).toBeLessThanOrEqual(1.5);
      await writer.press(documentKeys.end);
      await writer.press("Enter");
      await expect(writer).toHaveValue([line, line, "", line, ""].join("\n"));
      await expect
        .poll(async () => (await field.boundingBox())!.height)
        .toBeGreaterThan(settled + 20);
      await expect(
        page.locator(".messageEditorLine .overlayScrollbar"),
      ).toHaveCount(0);
    });
  }
}

test("the edited word and new line fit from the first paint while the bubble is still growing", async ({
  page,
}) => {
  await openEditorThread(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator(".messageEditButton").click();
  const input = page.locator(".messageEditorField textarea");
  const frames = await input.evaluate(async (element) => {
    const textarea = element as HTMLTextAreaElement;
    const bubble = textarea.closest(".userMessage")!;
    await Promise.all(
      bubble.getAnimations({ subtree: true }).map((motion) => motion.finished),
    );
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!;
    setValue.call(
      textarea,
      "A longer word is visible immediately.\nHere is the second line.",
    );
    textarea.dispatchEvent(new InputEvent("input", { bubbles: true }));
    const result = [];
    for (let frame = 0; frame < 20; frame++) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      result.push({
        bubble: bubble.getBoundingClientRect().width,
        width: textarea.getBoundingClientRect().width,
        wrapped: textarea.scrollHeight,
        textWidth:
          textarea.parentElement!.firstElementChild!.getBoundingClientRect()
            .width,
        frameWidth: textarea.parentElement!.getBoundingClientRect().width,
        frameHeight: textarea.parentElement!.getBoundingClientRect().height,
      });
    }
    return result;
  });
  const settled = frames.at(-1)!;
  const growing = frames.filter((frame) => frame.bubble + 1 < settled.bubble);
  for (const frame of frames) {
    expect(frame.frameWidth).toBeGreaterThanOrEqual(frame.textWidth);
    expect(frame.frameHeight + 1).toBeGreaterThanOrEqual(frame.wrapped);
  }
  expect(growing.length).toBeGreaterThan(0);
  for (const frame of growing) {
    expect(frame.width).toBeCloseTo(settled.width, 0);
    expect(frame.wrapped).toBe(settled.wrapped);
  }
});
