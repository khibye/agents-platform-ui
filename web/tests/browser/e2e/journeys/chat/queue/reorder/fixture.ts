import { expect, type Locator, type Page } from "@playwright/test";
import { showCandidate, snapshot } from "../../../../support/control-snapshot";

type Move = { action: string; id: string; index: number; revision: number };

export async function openQueue(
  page: Page,
  count: number,
  language = "en",
  label = (i: number) => "Queued message " + (i + 1),
) {
  const thread = snapshot("stopped", null);
  const queue = Array.from({ length: count }, (_, i) => ({
    id: "message-" + i,
    text: label(i),
    editing: false,
  }));
  const current = { ...thread, queue, revision: 0 };
  const moves: Move[] = [];
  await page.route("**/v1/threads/*/queue", (route) => {
    const move: Move = route.request().postDataJSON();
    moves.push(move);
    expect(move.action).toBe("move");
    expect(move.revision).toBe(0);
    const item = queue.find((entry) => entry.id === move.id)!;
    const remaining = queue.filter((entry) => entry.id !== move.id);
    const reordered = remaining.toSpliced(move.index, 0, item);
    return route.fulfill({
      json: { ...current, revision: 1, queue_revision: 1, queue: reordered },
    });
  });
  await showCandidate(page, current, { language, appearance: "light" });
  const list = page.locator(".queue");
  await expect(list.getByRole("group")).toHaveCount(count);
  return { list, moves, current };
}

export async function center(locator: Locator) {
  const rect = (await locator.boundingBox())!;
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
