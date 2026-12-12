import { expect, test } from "../../../../../coverage/fixture";
import { Workspace } from "../../../support/workspace";
import { configurePersonalHeaders } from "./helpers/personal-auth";

const office = "http://127.0.0.1:5180/mcp";
const demoCredential = "office-personal-demo";

test("Test with my credentials focuses the field without scrolling the form", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 540 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/v1/mcp-connections", route => route.fulfill({ json: { connections: [] } }));
  await page.route("**/v1/mcp-connections/check", route =>
    route.fulfill({ json: { status: "credentials_required", tools: [] } }),
  );
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await configurePersonalHeaders(editor);
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill(office);
  const check = editor.getByRole("button", { name: "Test with my credentials" });
  await expect(check).toBeVisible();
  await check.evaluate(async button => {
    const form = button.closest(".agentEditor")!;
    await Promise.allSettled(form.closest(".agentReveal")!.getAnimations({ subtree: true })
      .filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
    button.scrollIntoView({ block: "nearest", behavior: "instant" });
    const body = button.closest(".agentEditorBody")!;
    const canvas = button.closest(".homeShell .work")!;
    button.addEventListener("click", () => {
      const sample = () => [body.scrollTop, canvas.scrollTop];
      const frames = [sample()];
      const start = performance.now();
      const next = () => {
        frames.push(sample());
        if (performance.now() - start < 720) requestAnimationFrame(next);
        else button.setAttribute("data-test-scroll-frames", JSON.stringify(frames));
      };
      requestAnimationFrame(next);
    }, { capture: true, once: true });
  });
  await check.click();
  const input = editor.getByLabel("API key", { exact: true });
  await expect(input).toBeFocused();
  const cancel = editor.getByRole("button", { name: "Cancel test" });
  await expect(cancel).toHaveAttribute("data-test-scroll-frames", /.+/);
  const frames: number[][] = JSON.parse((await cancel.getAttribute("data-test-scroll-frames"))!);
  for (const frame of frames) expect(frame).toEqual(frames[0]);
});

test("personal authentication fits on desktop and additional headers reuse the editor row", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/mcp-connections", route => route.fulfill({ json: { connections: [] } }));
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("button", { name: "Authentication", exact: true }).click();
  await editor.getByRole("radio", { name: "Personal credentials" }).check();
  const first = editor.getByRole("textbox", { name: "Header name" });
  await first.fill("Authorization");
  const instructions = editor.getByRole("textbox", { name: "Where to find the value" });
  await instructions.fill("Copy the token from your system settings. ".repeat(8));
  const measureControls = () => editor.locator(".agentAuthHeader :is(input[type=text], input:not([type]), textarea, .agentAuthFormat .agentAuthOptions)")
    .evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
  const controls = await measureControls();
  expect(new Set(controls.map(rect => rect.bottom)).size).toBe(1);
  expect(await page.locator(".homeShell .work").evaluate(node => node.scrollHeight - node.clientHeight)).toBe(0);
  const before = await editor.boundingBox();
  const originalInput = await first.elementHandle();
  await editor.getByRole("button", { name: "Add header" }).click();
  await expect(editor.locator(".agentAuthPager").getByRole("status")).toHaveText("2 of 2");
  await expect(first).toHaveValue("");
  expect(await first.evaluate((input, original) => input === original, originalInput)).toBe(true);
  expect(await measureControls()).toEqual(controls);
  const pager = editor.locator(".agentAuthPager");
  await expect(pager.getByRole("button", { name: "Remove header 2" }).locator(".lucide-trash-2")).toBeVisible();
  await editor.getByRole("button", { name: "Previous header" }).click();
  await expect(first).toHaveValue("Authorization");
  expect((await editor.boundingBox())?.height).toBe(before?.height);
  await pager.getByRole("button", { name: "Remove header 1" }).click();
  await expect(first).toHaveValue("");
  await expect(pager.getByRole("button", { name: "Previous header" })).toHaveCount(0);
});

test("personal authentication stacks inside a narrow Hebrew dark editor", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "he", appearance: "dark", revision: 0 },
  }));
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.locator(".agentEditor");
  await editor.getByRole("button", { name: "אימות", exact: true }).click();
  await editor.getByRole("radio", { name: "פרטי גישה אישיים" }).check();
  await editor.getByRole("textbox", { name: "כתובת MCP" }).fill(office);
  await expect(editor.getByRole("button", { name: "הגדרת אימות" })).toBeVisible();
  await expect(editor.getByRole("textbox", { name: "היכן מוצאים את הערך" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("gateway registration gates Organizational SSO and signed-in users can use the registered MCP", async ({ page }) => {
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "Chaser name" }).fill("Organizational office");
  const endpoint = editor.getByRole("textbox", { name: "MCP endpoint" });
  const submit = editor.getByRole("button", { name: "Create Chaser", exact: true });
  await endpoint.fill("https://unregistered.example/mcp");
  await expect(editor.getByRole("alert")).toContainText("Register this MCP in the LiteLLM gateway");
  await expect(submit).toBeDisabled();
  await endpoint.fill(office);
  await expect(editor.getByRole("button", { name: "Tool policies" })).toHaveText(/10 tools/);
  await submit.click();
  await expect(editor).toHaveCount(0);

  const workspace = new Workspace(page);
  await workspace.open();
  await page.getByRole("button", { name: /^Start a chat/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Organizational office/ }).click();
  await expect(workspace.editor).toBeVisible();
  await workspace.send("List the offices");
  await expect(page.locator(".transcript .assistantResponse").last()).toContainText(/Cedar[\s\S]*Harbor[\s\S]*Maple/);
});

test("creator discovery is separate from a user's first-use personal credential", async ({ page }) => {
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "Chaser name" }).fill("Personal office");
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill(office);
  await editor.getByRole("button", { name: "Authentication", exact: true }).click();
  await editor.getByRole("radio", { name: "Personal credentials" }).check();
  const toolPolicies = editor.getByRole("button", { name: "Tool policies", exact: true });
  const toolStatus = editor.locator(".agentToolStatus");
  await expect(toolPolicies).toHaveAttribute("aria-expanded", "false");
  await editor.getByRole("button", { name: "Set up authentication" }).click();
  await expect(editor.getByRole("textbox", { name: "Header name" })).toBeFocused();
  await editor.getByRole("textbox", { name: "Header name" }).fill("Authorization");
  await editor.getByRole("radio", { name: "Bearer" }).check();
  await editor.getByRole("textbox", { name: "Credential label" }).fill("Office access token");
  await editor.getByRole("textbox", { name: "Where to find the value" }).fill("Copy your token from Office settings.");
  await editor.getByRole("button", { name: "Authentication", exact: true }).click();
  const check = editor.getByRole("button", { name: "Test with my credentials" });
  await expect(check).toHaveCount(1);
  await expect(check).toBeVisible();
  await expect(toolPolicies).toHaveAttribute("aria-expanded", "false");
  await expect(editor.locator(".agentCredentialSummary")).toContainText("Enter your own credentials");
  await check.press("Enter");
  await expect(toolPolicies).toHaveAttribute("aria-expanded", "true");
  const testToken = toolStatus.getByLabel("Office access token", { exact: true });
  await expect(testToken).toBeFocused();
  await testToken.fill(demoCredential);
  await editor.getByRole("button", { name: "Test connection", exact: true }).click();
  await expect(editor.getByRole("button", { name: "Tool policies" })).toHaveText(/10 tools/);
  await expect(editor.getByRole("region", { name: "list_offices" })).toBeVisible();
  await expect(editor.getByRole("button", { name: "Test connection", exact: true })).toHaveCount(0);
  await expect(editor.getByRole("button", { name: "Test with my credentials" })).toHaveCount(0);
  await expect(editor.getByText("These values are used only for this discovery check.")).toHaveCount(0);
  await editor.getByRole("button", { name: "Create Chaser", exact: true }).click();
  await expect(editor).toHaveCount(0);

  const workspace = new Workspace(page);
  await workspace.open();
  await page.getByRole("button", { name: /^Start a chat/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Personal office/ }).click();
  const form = dialog.getByRole("form", { name: "Connect to Personal office" });
  await expect(form.getByText("Copy your token from Office settings.")).toBeVisible();
  const token = form.getByLabel("Office access token");
  await expect(token).toHaveValue("");
  await token.fill("rejected-office-credential");
  await form.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("couldn’t be verified");
  await token.fill(demoCredential);
  await form.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(workspace.editor).toBeVisible();
  await workspace.send("List the offices");
  await expect(page.locator(".transcript .assistantResponse").last()).toContainText(/Cedar[\s\S]*Harbor[\s\S]*Maple/);
  expect(await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join("\n")))
    .not.toContain(demoCredential);
});
