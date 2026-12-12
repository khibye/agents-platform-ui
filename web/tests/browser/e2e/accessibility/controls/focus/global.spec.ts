import { expect, test } from "../../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../../support/control-snapshot";

for (const language of ["en", "he"])
  for (const appearance of ["light", "dark"]) {
    test(`autofocused Search and new-folder fields stay quiet until Tab entry in ${language} ${appearance}`, async ({
      page,
    }) => {
      await showCandidate(page, snapshot("stopped", null), {
        language,
        appearance,
      });
      const sidebar = page.getByRole("complementary");
      await sidebar
        .getByRole("button", {
          name: language === "he" ? "חיפוש" : "Search",
          exact: true,
        })
        .click();
      const input = sidebar.locator(".localSearch input");
      await expect(input).toBeFocused();
      await expect(sidebar.locator(".localSearch")).not.toHaveCSS(
        "outline-style",
        "solid",
      );
      await input.press("a");
      await expect(sidebar.locator(".localSearch")).not.toHaveCSS(
        "outline-style",
        "solid",
      );
      await input.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(input).toBeFocused();
      await expect(sidebar.locator(".localSearch")).toHaveCSS(
        "outline-style",
        "solid",
      );
      await input.press("Escape");
      await sidebar
        .getByRole("button", {
          name: language === "he" ? "תיקייה חדשה" : "New folder",
          exact: true,
        })
        .click();
      const form = sidebar.locator(".folderNameForm");
      const name = form.locator("input");
      await expect(name).toBeFocused();
      await expect(form).not.toHaveCSS("outline-style", "solid");
      await expect(name).not.toHaveCSS("outline-style", "solid");
      await name.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(name).toBeFocused();
      await expect(name).toHaveCSS("border-bottom-width", "2px");
      await name.click();
      await expect(name).not.toHaveCSS("outline-style", "solid");
      await page.reload();
      await expect(
        page.locator(".writingDesk textarea:not([aria-hidden])"),
      ).toBeFocused();
      await sidebar
        .getByRole("button", {
          name: language === "he" ? "חיפוש" : "Search",
          exact: true,
        })
        .click();
      await expect(input).toBeFocused();
      await expect(sidebar.locator(".localSearch")).not.toHaveCSS(
        "outline-style",
        "solid",
      );
    });
  }

for (const width of [1280, 390, 320])
  test(`language switching mirrors Pages and keeps the logo and globe stationary at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 850 });
    await showCandidate(page, snapshot("stopped", null));
    let language = "en";
    await page.route("**/v1/preferences", (route) => {
      if (route.request().method() === "PATCH")
        language = route.request().postDataJSON().language ?? language;
      return route.fulfill({
        json: { language, appearance: "light", revision: 1 },
      });
    });
    const globe = page.locator(".globalbar .tools button").first();
    const rail = page.locator("#workspace-pages");
    const launcher = page.locator(".railLauncher");
    const history = page.locator(".historyToggle");
    const wordmark = page.locator(".globalbar > .wordmark:first-child");
    const before = await globe.boundingBox();
    const originalWordmark = (await wordmark.boundingBox())!;
    const logo = wordmark.locator("img");
    await expect(logo).toHaveCSS("width", width > 820 ? "66px" : "57px");
    expect(originalWordmark.x).toBeLessThan(before!.x);
    if (width <= 820) {
      const launch = (await launcher.boundingBox())!;
      expect(originalWordmark.x + originalWordmark.width).toBeLessThanOrEqual(launch.x);
    }
    const originalHistory = (await history.boundingBox())!;
    expect(originalHistory.x + originalHistory.width / 2).toBeLessThan(
      width / 2,
    );
    if (width > 820) expect((await rail.boundingBox())!.x).toBe(0);
    await globe.click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const after = await globe.boundingBox();
    expect(Math.abs(after!.x - before!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
    const mirroredHistory = (await history.boundingBox())!;
    expect(mirroredHistory.x + mirroredHistory.width / 2).toBeGreaterThan(
      width / 2,
    );
    const mirroredWordmark = (await wordmark.boundingBox())!;
    expect(mirroredWordmark).toEqual(originalWordmark);
    if (width > 820) {
      const bounds = (await rail.boundingBox())!;
      expect(bounds.x + bounds.width).toBe(width);
      await expect
        .poll(async () => {
          const shell = (await page.locator(".shell").boundingBox())!;
          return shell.x + shell.width;
        })
        .toBeLessThanOrEqual(bounds.x);
    } else {
      const launch = (await launcher.boundingBox())!;
      expect(launch.x).toBeGreaterThan(width / 2);
      expect(launch.x + launch.width).toBeLessThan(after!.x);
      await launcher.click();
      const bounds = (await rail.boundingBox())!;
      expect(width - bounds.x - bounds.width).toBeLessThanOrEqual(9);
      await page.keyboard.press("Escape");
      await expect(launcher).toBeFocused();
    }
    await globe.click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    expect(
      Math.abs((await globe.boundingBox())!.x - before!.x),
    ).toBeLessThanOrEqual(1);
  });

for (const [width, language] of [[1440, "en"], [1440, "he"], [390, "en"], [390, "he"]] as const) {
  test(`the toolbar and canvas align on every destination at ${width}px in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.route("**/v1/preferences", route => route.fulfill({
      json: { language, appearance: "light", revision: 0 },
    }));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", language);

    const checkToolbar = async () => {
      const toolbar = (await page.locator(".globalbar").boundingBox())!;
      const canvas = (await page.locator(".shell .work").boundingBox())!;
      expect(canvas.y).toBe(toolbar.y + toolbar.height);
      const outerGap = language === "he"
        ? canvas.x
        : width - (canvas.x + canvas.width);
      expect(outerGap).toBeCloseTo(width > 820 ? 8 : 0, 2);
      const center = toolbar.y + toolbar.height / 2;
      const brand = page.getByRole("link", { name: language === "he" ? "אס" : "Ace", exact: true });
      await expect(brand).toHaveText("");
      for (const control of await page.locator(".wordmark, .wordmarkLogo, .tools button svg").all()) {
        const bounds = (await control.boundingBox())!;
        expect(Math.abs(bounds.y + bounds.height / 2 - center)).toBeLessThanOrEqual(0.5);
      }
      await expect(brand.locator("img")).toHaveCSS("width", width > 820 ? "66px" : "57px");
    };

    await checkToolbar();
    await page.getByRole("button", { name: language === "he" ? /^פתיחת צ׳אט/ : /^Start a chat/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Bookstore|חנות הספרים/ }).click();
    await expect(page.locator(".chatShell .work")).toBeVisible();
    await checkToolbar();
    if (width > 820) {
      const sidebar = (await page.locator(".chatShell .sidebar").boundingBox())!;
      expect(sidebar.y).toBe((await page.locator(".chatShell .work").boundingBox())!.y);
    }
    for (const path of ["/#/orchestration", "/#/connections", "/#/workspace?history=1"]) {
      await page.goto(path);
      await expect(page.locator(".homeShell .work")).toBeVisible();
      await checkToolbar();
    }
  });
}

test("the wordmark is a real workspace link with Back and opening in another tab", async ({
  page,
  context,
}) => {
  await showCandidate(page, snapshot("stopped", null));
  const initial = page.url();
  const brand = page.getByRole("link", { name: "Ace", exact: true });
  await expect(brand).toHaveAttribute("href", "#/workspace");
  const opened = context.waitForEvent("page");
  await brand.click({ modifiers: ["ControlOrMeta"] });
  const other = await opened;
  await expect(other).toHaveURL(/#\/workspace$/);
  await other.close();
  await expect(page).toHaveURL(initial);
  await brand.click();
  await expect(page).toHaveURL(/#\/workspace$/);
  await page.goBack();
  await expect(page).toHaveURL(initial);
  await brand.focus();
  await brand.press("Enter");
  await expect(page).toHaveURL(/#\/workspace$/);
});
