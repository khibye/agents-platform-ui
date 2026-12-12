import { expect, test } from "../../../../../coverage/fixture";

test("New folder reveals a collapsed Folders section and focuses a working editor", async ({
  page,
}) => {
  const folders = [
    { id: "existing", name: "Existing", parent_id: null, revision: 0 },
  ];
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "en", appearance: "light", revision: 0 },
    }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads: [], folders } }),
  );
  await page.route(
    (url) => url.pathname === "/v1/folders",
    async (route) => {
      const { name, parent_id } = route.request().postDataJSON();
      const folder = { id: "created", name, parent_id, revision: 0 };
      folders.push(folder);
      await route.fulfill({ json: folder });
    },
  );
  await page.goto("/#/conversations");
  const sidebar = page.locator("aside.sidebar");
  const heading = sidebar.locator(
    '[data-section="folders"] .historySectionHeading',
  );
  await heading.click();
  await expect(heading).toHaveAttribute("aria-expanded", "false");
  await sidebar
    .getByRole("button", { name: "New folder", exact: true })
    .click();
  const input = sidebar.getByRole("textbox", {
    name: "Folder name",
    exact: true,
  });
  await expect(input).toBeVisible();
  await expect(input).toBeFocused();
  await input.fill("Created from collapsed");
  await input.press("Enter");
  await expect(
    sidebar.getByRole("button", {
      name: "Created from collapsed",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(heading).toHaveAttribute("aria-expanded", "true");
  await expect(
    sidebar.getByRole("button", {
      name: "Created from collapsed",
      exact: true,
    }),
  ).toBeVisible();
  await heading.click();
  await page.reload();
  await expect(heading).toHaveAttribute("aria-expanded", "false");
});
