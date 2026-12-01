import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { measureDisclosure } from "../measurement/disclosure";

for (const history of ["short", "overflowing"]) {
  test(`closing activity at the bottom keeps a ${history} transcript against the composer`, async ({
    page,
  }) => {
    const workspace = new Workspace(page);
    await workspace.open();
    await workspace.newConversation();
    if (history === "overflowing") {
      await page.emulateMedia({ reducedMotion: "reduce" });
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
    const button = page.getByRole("button", { name: "Run activity" }).last();
    const pane = page.locator(".transcript");
    const response = page.locator(".assistantResponse").last();
    const gap = () =>
      response.evaluate(
        (el) =>
          document.querySelector(".dock")!.getBoundingClientRect().top -
          el.getBoundingClientRect().bottom,
      );
    const baseline = await gap();
    for (let cycle = 0; cycle < 3; cycle++) {
      await measureDisclosure(button);
      await pane.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      await expect.poll(gap).toBeCloseTo(baseline, 0);
      const closing = await measureDisclosure(button);
      expect(
        closing.every((frame) => Math.abs(frame.bottomGap - baseline) <= 2),
      ).toBe(true);
      await expect.poll(gap).toBeCloseTo(baseline, 0);
      await expect(pane).not.toHaveAttribute("data-reading-activity", "");
      await expect(
        page.getByRole("button", { name: "Jump to latest" }),
      ).toHaveCount(0);
    }
  });
}
