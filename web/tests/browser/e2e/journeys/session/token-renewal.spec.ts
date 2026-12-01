import { expect, test } from "../../../../coverage/fixture";

for (const failures of [1, 2]) {
  test(`organizational session recovers from ${failures} early API token rejection(s)`, async ({
    page,
  }) => {
    let attempts = 0,
      logins = 0,
      refreshes = 0,
      previous: string | undefined;
    const changed: boolean[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname === "/authorize") logins++;
      if (
        url.pathname === "/token" &&
        new URLSearchParams(request.postData() || "").get("grant_type") ===
          "refresh_token"
      )
        refreshes++;
    });
    await page.route("**/v1/agents", async (route) => {
      if (route.request().method() !== "GET") return route.continue();
      const token = (await route.request().allHeaders()).authorization;
      if (previous) changed.push(token !== previous);
      previous = token;
      if (++attempts > failures) return route.continue();
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: '{"detail":"Expired token"}',
      });
    });
    await page.goto("/#workspace");
    await expect(page.locator(".workspaceOverview")).toBeVisible();
    expect(attempts).toBe(failures + 1);
    expect(changed.every(Boolean)).toBe(true);
    expect(refreshes).toBe(1);
    expect(logins).toBe(failures === 2 ? 2 : 1);
    await expect(page).toHaveURL(/#workspace$/);
  });
}

test("restored page authenticates before showing protected history", async ({
  page,
}) => {
  await page.goto("/#workspace");
  await expect(page.locator(".workspaceOverview")).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    );
  });
  await expect(page.locator("#root")).toBeHidden();
  await page.evaluate(() => {
    sessionStorage.setItem("tact.organization.signed-out", "true");
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await expect(page.locator(".startupStatus button")).toBeVisible();
  await expect(page.locator(".workspaceOverview")).toHaveCount(0);
});
