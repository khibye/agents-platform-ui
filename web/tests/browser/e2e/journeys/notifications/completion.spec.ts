import { expect, test } from "../../../../coverage/fixture";
import { deliver } from "../reader-follow/pending/arrival/stream";
import {
  attention,
  desktopSwitch,
  enable,
  installDesktop,
  notices,
  openPreferences,
  openRunning,
  route,
} from "./fixture";

test("a foreground answer stays quiet and does not notify later on blur", async ({
  page,
}) => {
  await installDesktop(page);
  await openRunning(page);
  await enable(page);
  await deliver(page, "final", "Inventory checked");
  await expect(page.locator(".answer")).toHaveText("Inventory checked");
  await attention(page, false);
  await expect.poll(() => notices(page)).toBe(0);
  await deliver(page, "final", "Inventory checked");
  await expect.poll(() => notices(page)).toBe(0);
});

for (const hidden of [false, true]) {
  test(`a ${hidden ? "hidden" : "blurred"} tab notifies once and its click returns to the originating chat`, async ({
    page,
    context,
  }) => {
    await installDesktop(page);
    await openRunning(page);
    await enable(page);
    await route(page, "/workspace");
    await expect(page.locator(".workspaceOverview")).toBeVisible();
    await attention(page, false, !hidden);
    await deliver(page, "final", "Inventory checked");
    await expect.poll(() => notices(page)).toBe(1);
    await deliver(page, "final", "Inventory checked");
    await expect.poll(() => notices(page)).toBe(1);
    expect(
      await page.evaluate(() => window.desktopFixture.notices[0].title),
    ).toBe("Your answer is ready");
    const pages = context.pages().length;
    await page.evaluate(() => window.desktopFixture.notices[0].onclick?.());
    await expect(page).toHaveURL(/#\/chat\/control-fixture$/);
    await expect(page.locator(".answer")).toHaveText("Inventory checked");
    expect(context.pages()).toHaveLength(pages);
    expect(
      await page.evaluate(() => ({
        focuses: window.desktopFixture.focuses,
        closed: window.desktopFixture.notices[0].closed,
      })),
    ).toEqual({ focuses: 1, closed: true });
  });
}

test("two background app tabs deduplicate the same final with real origin locks and shared storage", async ({
  page,
  context,
}) => {
  await installDesktop(page);
  await openRunning(page);
  await enable(page);
  const second = await context.newPage();
  await installDesktop(second);
  await openRunning(second);
  await openPreferences(second);
  await expect(desktopSwitch(second)).toBeChecked();
  await attention(page, false);
  await attention(second, false, false);
  await Promise.all([
    deliver(page, "final", "Inventory checked"),
    deliver(second, "final", "Inventory checked"),
  ]);
  await expect
    .poll(async () => (await notices(page)) + (await notices(second)))
    .toBe(1);
  await openPreferences(page);
  await desktopSwitch(page).click();
  await expect(desktopSwitch(second)).not.toBeChecked();
});

test("permission is requested only by enabling; reload retains the setting without notifying saved state", async ({
  page,
}) => {
  await installDesktop(page, "default");
  await openRunning(page);
  await openPreferences(page);
  await expect(desktopSwitch(page)).not.toBeChecked();
  expect(await page.evaluate(() => window.desktopFixture.requests)).toBe(0);
  await enable(page);
  expect(await page.evaluate(() => window.desktopFixture.requests)).toBe(1);
  await page.reload();
  await page.waitForFunction(
    () => typeof window.emitActivityEvent === "function",
  );
  await expect.poll(() => notices(page)).toBe(0);
  await openPreferences(page);
  // Permission comes from the browser on every document; the fixture restores it explicitly.
  await page.evaluate(() => {
    window.desktopFixture.permission = "granted";
    window.dispatchEvent(new Event("focus"));
  });
  await expect(desktopSwitch(page)).toBeChecked();
  await desktopSwitch(page).press("Space");
  await expect(desktopSwitch(page)).not.toBeChecked();
  await desktopSwitch(page).press("Space");
  await expect(desktopSwitch(page)).toBeChecked();
  expect(await page.evaluate(() => window.desktopFixture.requests)).toBe(0);
});

test("hover leaves the dark notification switch surface transparent", async ({ page }) => {
  await installDesktop(page, "granted");
  await openRunning(page, { language: "en", appearance: "dark" });
  await openPreferences(page);
  const toggle = desktopSwitch(page);
  await expect(toggle).not.toBeChecked();
  await toggle.hover();
  await expect(toggle).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(toggle).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveCSS("outline-style", "solid");
});

test("denied permission explains browser settings and never re-prompts automatically", async ({
  page,
}) => {
  await installDesktop(page, "denied");
  await openRunning(page);
  await openPreferences(page);
  await expect(page.getByText("Allow notifications in your browser’s site settings.", { exact: true })).toBeVisible();
  await expect(desktopSwitch(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Recheck permission", exact: true }).click();
  expect(await page.evaluate(() => window.desktopFixture.requests)).toBe(0);
  await attention(page, false);
  await deliver(page, "final", "Inventory checked");
  await expect.poll(() => notices(page)).toBe(0);
});

test("another focused Tact tab suppresses a background completion", async ({
  page,
  context,
}) => {
  await installDesktop(page);
  await openRunning(page);
  await enable(page);
  const second = await context.newPage();
  await installDesktop(second);
  await openRunning(second);
  await attention(page, false, false);
  await attention(second, true);
  await expect
    .poll(() =>
      second.evaluate(async () =>
        (await navigator.locks.query()).held?.some(
          (lock) => lock.name.endsWith(":attention") && lock.mode === "shared",
        ),
      ),
    )
    .toBe(true);
  await deliver(page, "final", "Inventory checked");
  await expect(page.locator(".answer")).toHaveText("Inventory checked");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Object.keys(localStorage).some((key) => key.endsWith(":delivered")),
      ),
    )
    .toBe(true);
  expect(await notices(page)).toBe(0);
  expect(await notices(second)).toBe(0);
});

test("unsupported desktop notifications show localized Hebrew guidance without an enable action", async ({
  page,
}) => {
  await installDesktop(page);
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "Notification");
  });
  await openRunning(page, { language: "he", appearance: "dark" });
  await openPreferences(page);
  const row = page.locator(".desktopNotificationSetting");
  await expect(row.getByText("התראות בשולחן העבודה", { exact: true })).toBeVisible();
  await expect(row.getByText("לא זמין בדפדפן הזה.", { exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(row.getByRole("switch")).toHaveCount(0);
});

test("reopening a saved completed answer never produces a desktop notification", async ({
  page,
}) => {
  await installDesktop(page);
  await openRunning(page);
  await enable(page);
  await page.route(
    (url) => url.pathname === "/v1/threads/control-fixture",
    (route) =>
      route.fulfill({
        json: {
          id: "control-fixture",
          title: "Saved inventory",
          agent_id: "bookstore",
          last_message_at: 1764162000000,
          queue_revision: 0,
          queue: [],
          cursor: 2,
          run: { id: "run-fixture", status: "completed" },
          messages: [
            {
              id: "saved-answer",
              role: "assistant",
              content: "",
              result: {
                sections: [
                  { order: 1, content: "Saved answer", evidences: [] },
                ],
                unresolved: [],
              },
            },
          ],
        },
      }),
  );
  await page.reload();
  await expect(page.locator(".answer")).toHaveText("Saved answer");
  await attention(page, false, false);
  expect(await notices(page)).toBe(0);
  await openPreferences(page);
  await expect(desktopSwitch(page)).toBeChecked();
});
