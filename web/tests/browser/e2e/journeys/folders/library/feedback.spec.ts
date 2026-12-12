import { expect, test } from "../../../../../coverage/fixture";

test("a folder acknowledges the successful write and safely reverses a collapse", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const folders = [
    { id: "reading", name: "Reading", parent_id: null, revision: 0 },
    { id: "orders", name: "Orders", parent_id: "reading", revision: 0 },
  ];
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({ json: { language: "en", appearance: "light", revision: 0 } }),
  );
  await page.route((url) => url.pathname === "/v1/threads", (route) =>
    route.fulfill({ json: { threads: [], folders } }),
  );
  const response = Promise.withResolvers<void>();
  let writes = 0;
  await page.route("**/v1/folders/reading", async (route) => {
    writes += 1;
    await response.promise;
    folders[0] = { ...folders[0], name: "Library", revision: 1 };
    await route.fulfill({ json: folders[0] });
  });
  await page.goto("/#/conversations");
  const sidebar = page.getByRole("complementary", { name: "History" });
  const reading = sidebar.getByRole("button", { name: "Reading", exact: true });
  const orders = sidebar.getByRole("button", { name: "Orders", exact: true });
  await reading.click();
  await expect(orders).toBeVisible();
  const childId = await reading.getAttribute("aria-controls");
  const children = page.locator(`[id="${childId}"]`);
  await reading.click();
  await expect(children).toHaveAttribute("inert", "");
  await reading.press("Tab");
  await expect(orders).not.toBeFocused();
  await reading.click();
  await expect(children).not.toHaveAttribute("inert", "");
  await expect(orders).toBeVisible();

  await reading.hover();
  await sidebar.getByRole("button", { name: "Folder options for Reading" }).click();
  await page.getByRole("menuitem", { name: "Rename folder" }).click();
  const name = sidebar.getByRole("textbox", { name: "Folder name" });
  await name.fill("Library");
  await name.press("Enter");
  await name.press("Escape");
  await expect(sidebar.locator(".folderNameForm")).toHaveAttribute("aria-busy", "true");
  await expect(sidebar.locator(".folderRow[data-saved]")).toHaveCount(0);
  response.resolve();
  await expect(sidebar.locator(".folderRow[data-saved]")).toContainText("Library");
  await expect(sidebar.getByRole("status")).toHaveText("Folder saved");
  await expect(sidebar.getByRole("button", { name: "Library", exact: true })).toBeFocused();
  expect(writes).toBe(1);
});
