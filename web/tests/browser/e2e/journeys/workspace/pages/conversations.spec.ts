import { expect, test } from "../../../../../coverage/fixture";
import { openLongConversation } from "../../../support/long-thread";
import { prepareCandidate } from "../../../visual/reference/states";

const pages = { name: "Pages", exact: true };
const conversations = { name: "Conversations", exact: true };

test("Conversations reopens a saved thread after visiting another page", async ({
  page,
}) => {
  await openLongConversation(page);
  const navigation = page.getByRole("navigation", pages);
  const current = navigation.locator('[aria-current="page"]');
  await expect(current).toHaveAccessibleName(conversations.name);
  const savedThread = new URL(page.url()).hash.split("/").at(-1);
  await navigation.getByRole("link", { name: "Memory", exact: true }).click();
  await expect(current).toHaveAccessibleName("Memory");
  await navigation.getByRole("link", conversations).click();
  expect(new URL(page.url()).hash.split("/").at(-1)).toBe(savedThread);
  await expect(current).toHaveAccessibleName(conversations.name);
  await expect(page.locator("textarea:visible").first()).toBeFocused();
});

for (const size of ["desktop", "mobile"] as const) {
  test(`${size} Conversations offers an agent when history is empty`, async ({
    page,
  }) => {
    await prepareCandidate(page, { language: "en", dark: false }, size);
    const navigation = page.getByRole("navigation", pages);
    const launcher = page.getByRole("button", pages);
    if (size === "mobile") await launcher.click();
    const start = navigation.getByRole("button", conversations);
    await start.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(size === "mobile" ? launcher : start).toBeFocused();
    if (size === "mobile") await launcher.click();
    await expect(
      navigation.locator('[aria-current="page"]'),
    ).toHaveAccessibleName("Workspace");
  });
}
