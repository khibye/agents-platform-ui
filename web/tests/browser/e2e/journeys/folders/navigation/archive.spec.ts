import { expect, test } from "../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../support/control-snapshot";
import { emptyHistory } from "./fixture";

for (const language of ["en", "he"]) {
  test(`${language} empty archive expands beside folders and collapses without navigating`, async ({
    page,
  }) => {
    await emptyHistory(page, language);
    await page.goto("/#/workspace?history=1");
    const hebrew = language === "he";
    const sidebar = page.getByRole("complementary", {
      name: hebrew ? "היסטוריה" : "History",
      exact: true,
    });
    const archived = sidebar.getByRole("region", {
      name: hebrew ? "ארכיון" : "Archived",
      exact: true,
    });
    const toggle = archived.getByRole("button", {
      name: hebrew ? "ארכיון" : "Archived",
      exact: true,
    });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(
      sidebar.getByText(
        hebrew ? "אין צ'אטים בארכיון." : "No archived chats.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(page).toHaveURL(/#\/workspace\?history=1$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: hebrew ? "סביבת עבודה" : "Workspace",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Browse chats", exact: true }),
    ).toHaveCount(0);
    await expect(
      sidebar.getByRole("button", {
        name: hebrew ? "חזרה" : "Back",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      sidebar.getByRole("button", { name: "Reading group", exact: true }),
    ).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(
      sidebar.getByText(
        hebrew ? "אין צ'אטים בארכיון." : "No archived chats.",
        { exact: true },
      ),
    ).toBeHidden();
  });
}

test("restore is acknowledged inline then opens the recovered conversation", async ({
  page,
}) => {
  let stored = { ...snapshot("stopped", null), archived: true };
  await showCandidate(page, stored);
  const response = Promise.withResolvers<void>();
  let writes = 0;
  await page.route("**/v1/threads/control-fixture", async (route) => {
    if (route.request().method() !== "PATCH")
      return route.fulfill({ json: stored });
    writes += 1;
    expect(route.request().postDataJSON()).toMatchObject({
      archived: false,
      revision: 0,
    });
    await response.promise;
    stored = { ...stored, archived: false, metadataRevision: 1 };
    await route.fulfill({ json: stored });
  });
  const sidebar = page.getByRole("complementary", {
    name: "History",
    exact: true,
  });
  const archived = sidebar.getByRole("region", {
    name: "Archived",
    exact: true,
  });
  const toggle = archived.getByRole("button", {
    name: "Archived",
    exact: true,
  });
  if ((await toggle.getAttribute("aria-expanded")) === "false")
    await toggle.click();
  const restore = archived.getByRole("button", {
    name: "Restore chat · Review request",
    exact: true,
  });
  await expect(restore).toBeVisible();
  await restore.click();
  await expect(archived.getByRole("status")).toHaveText(
    "Restoring chat…",
  );
  await expect(restore).toBeDisabled();
  await restore.dispatchEvent("click");
  expect(writes).toBe(1);
  response.resolve();
  await expect(
    page.getByText("Chat restored", { exact: true }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("button", { name: "Review request", exact: true }),
  ).toBeVisible();
  await expect(restore).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".pinnedChatTitle")).toContainText(
    "Review request",
  );
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`restore reveals its offscreen History row after acknowledgement (${motion})`, async ({ page }) => {
    let stored = { ...snapshot("stopped", null), archived: true, queue: [] };
    const previous = Array.from({ length: 40 }, (_, index) => ({
      ...stored,
      id: `existing-${index}`,
      title: `Existing ${index}`,
      archived: false,
      last_message_at: stored.last_message_at - index - 1,
    }));
    const response = Promise.withResolvers<void>();
    await showCandidate(page, stored, { language: "en", appearance: "light" }, motion);
    await page.route(url => url.pathname === "/v1/threads", route => route.fulfill({
      json: { threads: [stored, ...previous] },
    }));
    await page.route("**/v1/threads/control-fixture", async route => {
      if (route.request().method() === "PATCH") {
        await response.promise;
        stored = { ...stored, archived: false, metadataRevision: 1 };
      }
      await route.fulfill({ json: stored });
    });
    await page.reload();

    const archive = page.getByRole("region", { name: "Archived", exact: true });
    const restore = archive.getByRole("button", { name: "Restore chat · Review request", exact: true });
    if (!(await restore.isVisible())) await archive.getByRole("button", { name: "Archived", exact: true }).click();
    await expect(restore).toBeVisible();
    const list = page.locator('[data-section="conversations"] .historySectionBody');
    await expect(list.getByRole("button", { name: "Existing 39", exact: true })).toBeAttached();
    await list.evaluate(async element => {
      const section = element.closest(".historySections")!;
      await Promise.allSettled(section.getAnimations({ subtree: true })
        .filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map(animation => animation.finished));
      element.scrollTop = element.scrollHeight;
    });
    const start = await list.evaluate(element => element.scrollTop);
    expect(start).toBeGreaterThan(100);
    await restore.click();
    await expect(archive.getByRole("status")).toHaveText("Restoring chat…");
    expect(await list.evaluate(element => element.scrollTop)).toBe(start);

    const track = await list.evaluateHandle(element => {
      const frames: number[] = [];
      const samples = new Promise<number[]>(resolve => {
        const started = performance.now();
        function sample() {
          frames.push(element.scrollTop);
          if (performance.now() - started < 850) requestAnimationFrame(sample);
          else resolve(frames);
        }
        requestAnimationFrame(sample);
      });
      return { samples };
    });
    response.resolve();
    const row = list.getByRole("button", { name: "Review request", exact: true });
    await expect(row).toHaveAttribute("aria-current", "page");
    const frames = await track.evaluate(result => result.samples);
    await track.dispose();
    expect(frames.at(-1)).toBeLessThan(4);
    const intermediate = new Set(frames.filter(top => top > 10 && top < start - 10));
    if (motion === "reduce") expect(intermediate.size).toBe(0);
    else expect(intermediate.size).toBeGreaterThan(3);
    await expect(row).toBeInViewport();
  });
}
