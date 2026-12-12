import { expect, test } from "../../../../../coverage/fixture";
import { openLongConversation } from "../../../support/long-thread";
import { prepareCandidate } from "../../../visual/reference/states";

const pages = { name: "Pages", exact: true };
const conversations = { name: "Chats", exact: true };

test("Chats reopens a saved thread after visiting another page", async ({
  page,
}) => {
  await openLongConversation(page);
  const navigation = page.getByRole("navigation", pages);
  const current = navigation.locator('[aria-current="page"]');
  await expect(current).toHaveAccessibleName(conversations.name);
  const savedThread = new URL(page.url()).hash.split("/").at(-1);
  await navigation.getByRole("link", { name: "Connected systems", exact: true }).click();
  await expect(current).toHaveAccessibleName("Connected systems");
  await navigation.getByRole("link", conversations).click();
  expect(new URL(page.url()).hash.split("/").at(-1)).toBe(savedThread);
  await expect(current).toHaveAccessibleName(conversations.name);
  await expect(page.locator("textarea:visible").first()).toBeFocused();
});

for (const size of ["desktop", "mobile"] as const) {
  test(`${size} Chats opens History beside Workspace when history is empty`, async ({
    page,
  }) => {
    await prepareCandidate(page, { language: "en", dark: false }, size);
    const navigation = page.getByRole("navigation", pages);
    const launcher = page.getByRole("button", pages);
    if (size === "mobile") await launcher.click();
    const start = navigation.getByRole("link", conversations);
    await start.click();
    await expect(page).toHaveURL(/#\/workspace\?history=1$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("complementary", { name: "History", exact: true }),
    ).toBeVisible();
    const history = page.getByRole("complementary", {
      name: "History",
      exact: true,
    });
    for (const name of ["Folders", "Chats", "Archived"])
      await expect(
        history.getByRole("region", { name, exact: true }),
      ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Workspace", exact: true }),
    ).toBeVisible();
    if (size === "mobile") {
      await expect(launcher).toBeFocused();
      await launcher.click();
    }
    await expect(
      navigation.locator('[aria-current="page"]'),
    ).toHaveAccessibleName("Chats");
  });
}
