import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

import { measureDisclosure } from "./measurement/disclosure";

for (const history of ["short", "overflowing"]) {
  test(`activity expansion holds its button and pushes the answer down in a ${history} transcript`, async ({
    page,
  }) => {
    const workspace = new Workspace(page);
    await workspace.open();
    await workspace.newConversation();
    if (history === "overflowing") {
      await workspace.send(
        "Check Piranesi at North branch.\n" + "Catalog notes\n".repeat(40),
      );
      await expect(workspace.primaryEvidence).toBeVisible();
    }
    await workspace.send("Check Piranesi at West branch");
    await expect(workspace.primaryEvidence).toHaveAttribute(
      "href",
      /inventory\/west/,
    );
    const response = page.locator(".assistantResponse").last();
    const button = response.getByRole("button", { name: "Run activity" });
    const answer = response.locator(".answer").first();
    const start = (await button.boundingBox())!.y;
    const answerStart = (await answer.boundingBox())!.y;
    const samples = await measureDisclosure(button);
    expect(
      new Set(samples.map((frame) => Math.round(frame.answer))).size,
    ).toBeGreaterThan(3);
    expect(samples.every((frame) => Math.abs(frame.button - start) <= 1)).toBe(
      true,
    );
    await expect(response.locator(".timeline")).toBeVisible();
    await expect
      .poll(async () => Math.abs((await button.boundingBox())!.y - start))
      .toBeLessThanOrEqual(2);
    expect((await answer.boundingBox())!.y).toBeGreaterThan(answerStart + 12);
    const jump = page.getByRole("button", { name: "Jump to latest" });
    await expect(jump).toHaveCount(0);
    expect(
      samples.every(
        (frame) =>
          !frame.jump &&
          frame.header === samples[0].header &&
          frame.dock === samples[0].dock,
      ),
    ).toBe(true);
    const closing = await measureDisclosure(button);
    expect(
      new Set(closing.map((frame) => Math.round(frame.answer))).size,
    ).toBeGreaterThan(3);
    expect(closing.every((frame) => Math.abs(frame.button - start) <= 1)).toBe(
      true,
    );
    const reversed = await measureDisclosure(button, true);
    expect(reversed.every((frame) => Math.abs(frame.button - start) <= 1)).toBe(
      true,
    );
    expect(Math.abs(reversed.at(-1)!.answer - answerStart)).toBeLessThanOrEqual(
      1,
    );
    expect([...closing, ...reversed].some((frame) => frame.jump)).toBe(false);
    await expect(response.locator(".timeline")).toHaveCount(0);
    await expect(jump).toHaveCount(0);
    await expect
      .poll(async () => Math.abs((await button.boundingBox())!.y - start))
      .toBeLessThanOrEqual(2);
  });
}
