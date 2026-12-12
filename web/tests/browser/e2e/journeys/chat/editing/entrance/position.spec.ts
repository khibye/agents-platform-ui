import { expect, test } from "../../../../../../coverage/fixture";
import { showCandidate } from "../../../../support/control-snapshot";
import { editableThread } from "../fixture";
import { sampleEditMotion } from "./frames";

for (const language of ["en", "he"])
  for (const upward of [true, false])
    for (const reduced of [true, false]) {
      test(`${language} editor opens and closes with pinned controls (${upward ? "room above" : "near top"}) (reduced=${reduced})`, async ({
        page,
      }) => {
        const thread = editableThread();
        const messages = Array.from({ length: 40 }, (_, index) =>
          thread.messages.map((message) => ({
            ...message,
            id: message.id + index,
          })),
        ).flat();
        await showCandidate(
          page,
          { ...thread, messages },
          {
            language,
            appearance: language === "he" ? "dark" : "light",
          },
          reduced ? "reduce" : "no-preference",
        );
        const row = page.locator(".question").nth(23);
        await expect(row).toBeVisible();
        const writer = page.locator(".writingDesk textarea");
        const draft = "A draft awaiting review\n".repeat(6);
        await writer.fill(draft);
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(() =>
            writer.evaluate((node) => node.scrollHeight - node.clientHeight),
          )
          .toBeLessThanOrEqual(1);
        // Container units can still reflect the old dock size for one layout.
        const rail = page.locator(".turnMarks");
        await expect
          .poll(() =>
            rail.evaluate((node) => {
              const stage = node.closest(".transcriptStage")!;
              return stage.clientHeight - node.clientHeight;
            }),
          )
          .toBe(32);
        await row.evaluate(async (message) => {
          const pane = message.closest(".chatShell")!;
          const animations = pane.getAnimations({ subtree: true });
          await Promise.allSettled(animations
            .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
            .map((animation) => animation.finished));
        });
        await row.evaluate(
          (row, inset) => {
            const pane = row.closest(".transcript")!;
            pane.scrollTop +=
              row.getBoundingClientRect().top -
              pane.getBoundingClientRect().top -
              inset;
            const rail = document.querySelector(".turnMarks")!;
            rail.scrollTop = 70;
          },
          upward ? 124 : 20,
        );
        const { initial, frames } = await sampleEditMotion(row, "open");
        expect(initial.railScroll).toBeGreaterThan(0);
        const last = frames.at(-1)!;
        expect(last.height).toBeCloseTo(initial.height, 0);
        expect(last.saveY).toBeCloseTo(last.trigger.y, 0);
        expect(frames.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(
          !reduced,
        );
        const edge = upward ? "bottom" : "top";
        for (const frame of frames) {
          expect(Math.abs(frame[edge] - initial[edge])).toBeLessThanOrEqual(1);
          expect(
            Math.abs(frame.trigger.x - initial.trigger.x),
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(frame.trigger.y - initial.trigger.y),
          ).toBeLessThanOrEqual(1);
          expect(frame.dock).toBe(initial.dock);
          expect(frame.rail).toBe(initial.rail);
          expect(frame.railScroll).toBe(initial.railScroll);
        }
        await expect(writer).toBeDisabled();
        await expect(writer).toHaveValue(draft);
        await expect(page.locator(".messagePauseReason")).toBeVisible();
        const field = row.getByRole("textbox");
        await field.fill("One line\nSecond line\nThird line");
        await expect
          .poll(async () => (await row.boundingBox())!.height)
          .toBeGreaterThan(initial.height + 28);
        const closing = await sampleEditMotion(row, "close");
        expect(closing.frames.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(
          !reduced,
        );
        expect(
          closing.frames.some(
            (frame) =>
              frame.height > initial.height + 1 &&
              frame.height < closing.initial.height - 1,
          ),
        ).toBe(!reduced);
        for (const frame of closing.frames) {
          // Account for the browser rounding each frame's scroll offset.
          expect(
            Math.round(Math.abs(frame[edge] - initial[edge])),
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(frame.trigger.x - initial.trigger.x),
          ).toBeLessThanOrEqual(1);
          expect(
            Math.round(Math.abs(frame.trigger.y - initial.trigger.y)),
          ).toBeLessThanOrEqual(1);
          expect(frame.dock).toBe(initial.dock);
          expect(frame.rail).toBe(initial.rail);
        }
        await expect(row.locator(".messageEditButton")).toBeFocused();
        await expect(writer).toBeEnabled();
        await expect(writer).toHaveValue(draft);
        await expect
          .poll(async () => Math.abs((await row.boundingBox())!.y - initial.top))
          .toBeLessThanOrEqual(1);
      });
    }
