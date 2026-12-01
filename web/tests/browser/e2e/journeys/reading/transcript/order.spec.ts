import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { responseBoxes } from "./geometry";

test("agent identity, activity, answer and its own evidence remain in order live and after refresh", async ({
  page,
}) => {
  const chat = new Workspace(page);
  await chat.open();
  await chat.newConversation();
  for (const branch of ["central", "north"]) {
    await chat.send("Check availability of Piranesi at " + branch + " branch");
    await expect(page.locator(".streamingAnswer")).toBeVisible();
    const live = await responseBoxes(
      page,
      ".question,.agent,.activityToggle,.streamingAnswer",
    );
    const turn = live.slice(
      live.map((box) => box.kind).lastIndexOf("question"),
    );
    expect(turn.map((box) => box.kind)).toEqual([
      "question",
      "agent",
      "activityToggle",
      "answer",
    ]);
    for (let i = 1; i < turn.length; i++)
      expect(turn[i - 1].bottom).toBeLessThanOrEqual(turn[i].top + 1);
    await expect(chat.primaryEvidence).toHaveAttribute(
      "href",
      new RegExp("/inventory/" + branch + "/piranesi"),
    );
  }
  async function completedResponses() {
    const boxes = await responseBoxes(
      page,
      ".question,.agent,.activityToggle,.answer,.citation",
    );
    const response = [
      "question",
      "agent",
      "activityToggle",
      "answer",
      "citation",
      "answer",
      "citation",
      "answer",
      "citation",
      "citation",
    ];
    expect(boxes.map((box) => box.kind)).toEqual([...response, ...response]);
    for (let i = 1; i < boxes.length; i++)
      expect(boxes[i - 1].bottom).toBeLessThanOrEqual(boxes[i].top + 1);
    for (const [index, branch] of ["central", "north"].entries()) {
      const parts = page
        .locator(".assistantResponse")
        .nth(index)
        .locator(".answer");
      await expect(parts).toHaveCount(3);
      const expected = [
        ["/inventory/" + branch + "/piranesi"],
        ["/books/piranesi"],
        ["central", "north", "west"]
          .filter((other) => other !== branch)
          .map((other) => "/inventory/" + other + "/piranesi"),
      ];
      for (let n = 0; n < expected.length; n++) {
        const paths = await parts
          .nth(n)
          .locator("..")
          .locator(".citation a")
          .evaluateAll((links) =>
            links
              .map((a) => new URL((a as HTMLAnchorElement).href).pathname)
              .sort(),
          );
        expect(paths).toEqual(expected[n].sort());
      }
      await expect(parts.nth(1)).toContainText(/Susanna Clarke/);
      await expect(parts.nth(1)).toContainText(/Hardcover/i);
    }
  }
  await completedResponses();
  await page.reload();
  await expect(chat.evidence).toHaveCount(8);
  await completedResponses();
});
