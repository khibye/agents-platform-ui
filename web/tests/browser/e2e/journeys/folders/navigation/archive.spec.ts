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
