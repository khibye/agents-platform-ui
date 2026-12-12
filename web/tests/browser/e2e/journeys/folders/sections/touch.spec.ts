import { checkHistoryBounds } from "../history-bounds";
import { expect, test } from "../../../../../coverage/fixture";

test("coarse pointer separators provide 24px touch targets and keep section content contained during resize", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const target = window as Window & { layoutWrites: number };
    target.layoutWrites = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key.startsWith("tact:history-layout:"))
        target.layoutWrites += 1;
      return original.call(this, key, value);
    };
  });
  await page.setViewportSize({ width: 390, height: 650 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 1,
  });
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "en", appearance: "light", revision: 0 },
    }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) =>
      route.fulfill({
        json: {
          threads: Array.from({ length: 24 }, (_, index) => ({
            id: `chat-${index}`, title: `Chat ${index}`,
            agent_id: "bookstore", archived: false, last_message_at: 1764162000000 + index,
            bookmarks: [], metadataRevision: 0, messages: [], queue: [],
            queue_revision: 0, cursor: 0, run: null,
          })),
          folders: Array.from({ length: 24 }, (_, index) => ({
            id: `folder-${index}`, name: `Folder ${index}`, parent_id: null, revision: 0,
          })),
        },
      }),
  );
  await page.goto("/#/conversations");
  const sidebar = page.locator("aside.sidebar");
  await page
    .locator(".historyRail")
    .evaluate((element) =>
      Promise.all(
        element
          .getAnimations()
          .map((animation) => animation.finished.catch(() => {})),
      ),
    );
  const separator = sidebar.getByRole("separator").first();
  await expect(separator).toHaveCSS("height", "24px");
  const section = sidebar.locator(".historySection").first();
  const before = (await section.boundingBox())!.height;
  const target = (await separator.boundingBox())!;
  const x = target.x + target.width / 2;
  const y = target.y + 2;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (const delta of [12, 24, 36]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y + delta }],
    });
    const contained = await sidebar
      .locator(".historySection")
      .evaluateAll((sections) =>
        sections.every((section) => {
          const body = section.querySelector(
            ".historySectionBody",
          ) as HTMLElement;
          const bounds = section.getBoundingClientRect();
          return (
            body.hidden || body.getBoundingClientRect().bottom <= bounds.bottom
          );
        }),
      );
    expect(contained).toBe(true);
    expect(
      await page.evaluate(
        () => (window as Window & { layoutWrites: number }).layoutWrites,
      ),
    ).toBe(0);
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  expect(
    await page.evaluate(
      () => (window as Window & { layoutWrites: number }).layoutWrites,
    ),
  ).toBe(1);
  expect((await section.boundingBox())!.height).toBeGreaterThan(before + 20);
  const resized = (await section.boundingBox())!.height;
  await page.reload();
  await expect(section).toBeVisible();
  expect((await section.boundingBox())!.height).toBeCloseTo(resized, 0);
  await checkHistoryBounds(sidebar);
});
