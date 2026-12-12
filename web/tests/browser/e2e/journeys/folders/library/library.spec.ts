import { expect, test } from "../../../../../coverage/fixture";

test("Chats opens existing History folders beside the welcome when there are no active chats", async ({
  page,
}) => {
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
          threads: [],
          folders: [
            {
              id: "reading",
              name: "Reading group",
              parent_id: null,
              revision: 0,
            },
          ],
        },
      }),
  );
  await page.goto("/");
  const pages = page.getByRole("navigation", { name: "Pages", exact: true });
  await pages.getByRole("link", { name: "Chats" }).click();
  await expect(page).toHaveURL(/#\/workspace\?history=1$/);
  await expect(
    page.getByRole("heading", { name: "Workspace", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Chats", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Reading group", { exact: true })).toBeVisible();
  const history = page.getByRole("complementary", {
    name: "History",
    exact: true,
  });
  await expect(
    history
      .getByRole("region", { name: "Folders", exact: true })
      .getByRole("button", { name: "Reading group", exact: true }),
  ).toBeVisible();
  await expect(
    history.getByRole("region", { name: "Chats", exact: true }),
  ).toBeVisible();
  await expect(
    history
      .getByRole("region", { name: "Archived", exact: true })
      .getByRole("button", { name: "Archived", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.reload();
  await expect(page.getByText("Reading group", { exact: true })).toBeVisible();
});
