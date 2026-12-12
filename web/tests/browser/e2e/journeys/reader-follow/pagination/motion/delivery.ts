import { expect } from "@playwright/test";
import type { Workspace } from "../../../../support/workspace";
import { arrivalCount } from "./records";

export async function steerThenResume(chat: Workspace, language: string) {
  const { page } = chat;
  const north = "Check availability of Piranesi at North branch";
  const central = "Check availability of Piranesi at Central branch again";
  const rows = page.locator(".queueFrame").getByRole("group");
  // Each command owns the composer until Core acknowledges it.
  await chat.send(north);
  await expect(rows).toHaveText([north]);
  await chat.send(central);
  await expect(rows).toHaveText([north, central]);
  expect(await arrivalCount(page)).toBe(2);
  await page.locator(".runIcon").click();
  await expect(page.locator(".runIcon .lucide-play")).toBeVisible();

  const button = (en: string, he: string) =>
    page.getByRole("button", {
      name: language === "he" ? he : en,
      exact: true,
    });
  await button("Pause queue", "השהיית התור").click();
  const resume = button("Resume queue", "המשך שליחת ההודעות בתור");
  await expect(resume).toBeVisible();
  await button("Steer now", "הכוונה כעת").first().click();
  await expect.poll(() => arrivalCount(page)).toBe(3);
  await expect(chat.questions.last()).toHaveText(north);
  await expect(chat.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/north\/piranesi/,
  );
  await expect(rows).toHaveText([central]);
  await resume.click();
  await expect(chat.questions.last()).toHaveText(central);
  await expect(chat.primaryEvidence).toHaveAttribute(
    "href",
    /\/inventory\/central\/piranesi/,
  );
  await expect.poll(() => arrivalCount(page)).toBe(4);
  await expect(page.locator(".queueFrame")).toHaveCount(0);
}

export function expectVisibleArrivals(records: Window["arrivalFrames"]) {
  expect(records).toHaveLength(4);
  expect(new Set(records.map((row) => row.key)).size).toBe(4);
  for (const row of records) {
    expect(row.duration).toBeGreaterThanOrEqual(180);
    expect(row.duration).toBeLessThanOrEqual(240);
    expect(
      row.frames.some(
        (frame) =>
          frame.visible &&
          frame.effectiveOpacity > 0.15 &&
          frame.opacity < 0.85 &&
          frame.shift > 2,
      ),
    ).toBe(true);
    expect(
      Math.max(...row.frames.map((frame) => frame.overlap)),
    ).toBeLessThanOrEqual(0);

    const settled = row.frames.at(-1)!;
    expect(settled.opacity).toBeCloseTo(1, 2);
    expect(settled.shift).toBeCloseTo(0, 2);
  }
  // A long, regular send enters through the clipped transcript while the edge
  // is still in motion instead of appearing only after the scroll settles.
  expect(records[1].frames.some(frame =>
    frame.visible && frame.opacity < .96 && frame.remaining > 8,
  )).toBe(true);
}
