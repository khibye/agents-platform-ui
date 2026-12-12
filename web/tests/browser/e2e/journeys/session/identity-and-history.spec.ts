import { coverageContext, expect, test } from "../../../../coverage/fixture";
import { Workspace } from "../../support/workspace";

test("organizational redirect, inventory stream, source page and history in a fresh session", async ({
  page,
  browser,
  baseURL,
}) => {
  const workspace = new Workspace(page);
  const redirects: URL[] = [];
  page.on("request", (request) => {
    const address = new URL(request.url());
    if (address.pathname === "/authorize") redirects.push(address);
  });
  await workspace.open();
  expect(
    redirects.some(
      (url) => url.searchParams.get("code_challenge_method") === "S256",
    ),
  ).toBeTruthy();
  await workspace.newConversation();
  const prompt = "Check availability for Piranesi at Central branch";
  const response = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      r.url().endsWith("/v1/chat/completions"),
  );
  await workspace.send(prompt);
  expect((await response).headers()["content-type"]).toContain(
    "text/event-stream",
  );
  await expect(workspace.questions.last()).toHaveText(prompt);
  await expect(workspace.evidence.first()).toBeVisible();
  const threadURL = page.url();
  const source = await workspace.evidence.first().getAttribute("href");
  expect(source).toBeTruthy();
  const recordURL = new URL(source!, threadURL);
  expect(recordURL.origin).not.toBe(new URL(threadURL).origin);
  expect(recordURL.searchParams.has("access_token")).toBeFalsy();
  const popup = page.waitForEvent("popup");
  await workspace.evidence.first().click();
  const record = await popup;
  await expect(record.locator("body")).toContainText(/Piranesi/i);
  await record.close();

  const second = await browser.newContext({ baseURL });
  const collect = await coverageContext(second);
  try {
    const restored = await second.newPage();
    await restored.goto(threadURL);
    await expect(restored.locator(".transcript .userMessageText")).toHaveText(prompt);
    await expect(
      restored.locator(".transcript .citation a").first(),
    ).toHaveAttribute("href", source!);
  } finally {
    await collect();
    await second.close();
  }
});

test("an abandoned empty draft never enters recent history", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  const before = await page.locator(".resumeRow").allTextContents();
  await workspace.newConversation();
  await workspace.editor.fill("An unsent draft");
  await page.getByRole("link", { name: "Workspace", exact: true }).click();
  await page.reload();
  await expect(page.locator(".workspaceOverview")).toBeVisible();
  expect(await page.locator(".resumeRow").allTextContents()).toEqual(before);
});

test("organization sign-out survives refresh and allows a fresh SSO round trip", async ({
  page,
}) => {
  const workspace = new Workspace(page);
  await workspace.open();
  await workspace.newConversation();
  await expect(page.locator("aside.sidebar")).not.toContainText(/Charlie|Organization account/i);
  await page.getByRole("button", { name: "Preferences", exact: true }).press("Enter");
  const account = page.locator(".platformRow").filter({ hasText: "Organization sign-in" });
  await expect(account).toContainText("charlie");
  const signOut = account.getByRole("button", { name: "Sign out", exact: true });
  await signOut.focus();
  await expect(signOut).toBeFocused();
  await signOut.press("Enter");
  const signIn = page.getByRole("button", {
    name: "Sign in with organization",
  });
  await expect(signIn).toBeVisible();
  await page.reload();
  await expect(signIn).toBeVisible();
  await signIn.click();
  await expect(
    page.getByRole("heading", { name: "Workspace", exact: true }),
  ).toBeVisible();
});
