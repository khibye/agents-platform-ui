import { expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("a turn presents identity and activity before its answer and evidence through reload", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await workspace.send("Check availability of Piranesi");
  const response = page.locator(".assistantResponse");
  const sentTimes = page.locator(".transcriptSentTime");
  let originalTimes: (string | null)[] = [];
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(workspace.evidence.first()).toBeVisible();
    await expect(response).toHaveCount(1);
    await expect(response.locator(".agent")).toHaveCount(1);
    await expect(sentTimes).toHaveCount(2);
    const dates = await sentTimes.evaluateAll(elements => elements.map(element => element.getAttribute("datetime")));
    if (reload) expect(dates).toEqual(originalTimes);
    else originalTimes = dates;
    const order = await response
      .locator(".agent,.activityToggle,.answer,.citation")
      .evaluateAll((elements) => elements.map((el) => el.className));
    expect(order.slice(0, 4)).toEqual([
      "agent",
      "activityToggle",
      "answer",
      "citation",
    ]);
    await response.getByRole("button", { name: "Run activity" }).click();
    await expect(response.locator(".timeline")).toBeVisible();
  }
});
