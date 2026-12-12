import { expect, test } from "../../../../../coverage/fixture";
import { configurePersonalHeaders } from "./helpers/personal-auth";

test("review external tools, then edit and delete a created preview agent", async ({ page }) => {
  await page.goto("/#/connections");
  await expect(page.getByRole("button", { name: "Edit Chaser Reception", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const create = page.getByRole("form", { name: "Create Chaser", exact: true });
  await create.getByRole("textbox", { name: "Chaser name" }).fill("Reception");
  await create.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await create.getByRole("button", { name: "Tool policies", exact: true }).click();
  const enabled = create.getByRole("button", { name: "Enable lookup_office" });
  const lookup = create.getByRole("button", { name: "lookup_office", exact: true });
  await expect(create.getByRole("button", { name: "Enable list_offices" })).toHaveAttribute("aria-pressed", "true");
  await expect(enabled).toHaveAttribute("aria-pressed", "true");
  await enabled.click();
  await expect(enabled).toHaveAttribute("aria-pressed", "false");
  await expect(lookup).not.toHaveAttribute("aria-current", "true");
  await enabled.click();
  await expect(enabled).toHaveAttribute("aria-pressed", "true");
  await lookup.click();
  const tool = create.getByRole("region", { name: "lookup_office", exact: true });
  await expect(lookup).toHaveAttribute("aria-current", "true");
  await expect(create.locator(".agentPolicyPanel")).toHaveCount(1);
  const evidence = tool.getByRole("switch", { name: "Use as evidence" });
  const approval = tool.getByRole("switch", { name: "Require approval" });
  await expect(approval).toBeChecked();
  await tool.getByText("Lets the Chaser cite sources returned by this tool.", { exact: true }).click();
  await expect(evidence).toBeChecked();
  await tool.getByText("Requires human approval before the tool runs.", { exact: true }).click();
  await expect(approval).not.toBeChecked();
  const timeout = tool.getByRole("spinbutton", { name: "Timeout (seconds)" });
  const calls = tool.getByRole("spinbutton", { name: "Calls per run" });
  const timeoutHelp = "Maximum time per call, in seconds.";
  const callsHelp = "Maximum calls per Chaser run.";
  await expect(timeout).toHaveAccessibleDescription(timeoutHelp);
  await expect(calls).toHaveAccessibleDescription(callsHelp);
  await tool.getByText(timeoutHelp, { exact: true }).click();
  await expect(timeout).not.toBeFocused();
  await tool.getByText(callsHelp, { exact: true }).click();
  await expect(calls).not.toBeFocused();
  await create.getByRole("button", { name: "list_offices", exact: true }).click();
  await expect(create.getByRole("region", { name: "list_offices", exact: true })).toBeVisible();
  await lookup.click();
  await expect(evidence).toBeChecked();
  await expect(approval).not.toBeChecked();
  await create.getByRole("button", { name: "Enable list_offices" }).click();
  await create.getByRole("button", { name: "Create Chaser", exact: true }).click();
  await page.reload();

  await page.getByRole("button", { name: "Edit Chaser Reception", exact: true }).click();
  const editor = page.getByRole("form", { name: "Edit Chaser", exact: true });
  await expect(editor.getByRole("textbox", { name: "MCP endpoint" })).toHaveValue("http://127.0.0.1:5180/mcp");
  await editor.getByRole("button", { name: "Tool policies", exact: true }).click();
  await expect(editor.getByRole("button", { name: "Enable list_offices" })).toHaveAttribute("aria-pressed", "false");
  await editor.getByRole("button", { name: "lookup_office", exact: true }).click();
  const savedTool = editor.getByRole("region", { name: "lookup_office", exact: true });
  await expect(editor.getByRole("button", { name: "Enable lookup_office" })).toHaveAttribute("aria-pressed", "true");
  await expect(savedTool.getByRole("switch", { name: /^Use as evidence/ })).toBeChecked();
  await expect(savedTool.getByRole("switch", { name: /^Require approval/ })).not.toBeChecked();
  await editor.getByRole("textbox", { name: "Chaser name" }).fill("Office assistant");
  await editor.getByRole("button", { name: "Save Chaser", exact: true }).click();

  await page.getByRole("button", { name: "Delete Chaser Office assistant" }).click();
  const confirmation = page.getByRole("dialog", { name: "Delete Chaser", exact: true });
  const row = page.getByRole("listitem").filter({ hasText: "Office assistant" });
  await confirmation.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(confirmation).toBeHidden();
  await expect(row).toBeVisible();
  await page.getByRole("button", { name: "Delete Chaser Office assistant" }).click();
  await confirmation.getByRole("button", { name: "Delete Chaser", exact: true }).click();
  await expect(row).toHaveCount(0);
});

test("SDK defaults, endpoint changes, email grants, and images persist as preview configuration", async ({ page }) => {
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const create = page.getByRole("form", { name: "Create Chaser", exact: true });
  await create.getByRole("textbox", { name: "Chaser name" }).fill("Library specialist");
  await create.getByRole("textbox", { name: "MCP endpoint" }).fill("http://localhost:8103/mcp");
  await create.getByRole("button", { name: "Tool policies", exact: true }).click();
  await create.getByRole("button", { name: "reserve_book", exact: true }).click();
  const reserve = create.getByRole("region", { name: "reserve_book", exact: true });
  await expect(reserve.getByText("Reported by server", { exact: true })).toBeVisible();
  await expect(reserve.getByRole("switch", { name: /^Require approval/ })).toBeChecked();
  await expect(reserve.getByRole("switch", { name: /^Require approval/ })).toBeDisabled();
  await expect(reserve.getByRole("spinbutton", { name: /^Calls per run/ })).toHaveValue("1");
  const toolTops = await reserve.locator("input[type=number]").evaluateAll(fields =>
    fields.map(field => Math.round(field.getBoundingClientRect().top)),
  );
  expect(toolTops).toHaveLength(2);
  expect(new Set(toolTops).size).toBe(1);

  await create.getByRole("button", { name: "Chaser admins", exact: true }).click();
  await expect(create.getByLabel("Admin type")).toHaveCount(0);
  const address = create.getByRole("textbox", { name: "User or group email", exact: true });
  const add = create.getByRole("button", { name: "Add admin", exact: true });
  const [addressBounds, addBounds] = await Promise.all([address.boundingBox(), add.boundingBox()]);
  expect(addressBounds!.y + addressBounds!.height).toBeCloseTo(addBounds!.y + addBounds!.height);
  await address.fill("a");
  await add.click();
  await expect(address).toHaveAttribute("aria-invalid", "true");
  for (const email of ["Reader@try.bro", "Blabla@try.bro"]) {
    await address.fill(email);
    await add.click();
  }
  await expect(create.getByRole("button", { name: "Remove admin reader@try.bro", exact: true })).toBeVisible();
  await expect(create.getByRole("button", { name: "Remove admin blabla@try.bro", exact: true })).toBeVisible();
  await address.fill("BLABLA@TRY.BRO");
  await add.click();
  await expect(create.getByRole("button", { name: "Remove admin blabla@try.bro", exact: true })).toHaveCount(1);
  await address.clear();

  await expect(create.getByText("System logo", { exact: true })).toBeVisible();
  const addLogo = create.getByRole("button", { name: "Add logo", exact: true });
  await expect(addLogo).toHaveCSS("width", "30px");
  const chooser = page.waitForEvent("filechooser");
  await addLogo.click();
  await (await chooser).setFiles({
    name: "system.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==", "base64"),
  });
  await expect(create.locator("img.agentAvatar")).toBeVisible();
  await configurePersonalHeaders(create);
  await create.getByRole("textbox", { name: "MCP endpoint" }).fill("https://preview-mcp.example.com/new");
  await expect(reserve).toHaveCount(0);
  await create.getByRole("button", { name: "Create Chaser", exact: true }).click();
  await page.reload();

  await page.getByRole("button", { name: "Edit Chaser Library specialist", exact: true }).click();
  const editor = page.getByRole("form", { name: "Edit Chaser", exact: true });
  await expect(editor.getByRole("textbox", { name: "MCP endpoint" })).toHaveValue("https://preview-mcp.example.com/new");
  await editor.getByRole("button", { name: "Chaser admins", exact: true }).click();
  await expect(editor.getByRole("button", { name: "Remove admin reader@try.bro", exact: true })).toBeVisible();
  await expect(editor.getByRole("button", { name: "Remove admin blabla@try.bro", exact: true })).toBeVisible();
  await expect(editor.locator("img.agentAvatar")).toBeVisible();
  await expect(editor.getByRole("button", { name: "Replace logo" })).toBeVisible();
  await editor.getByRole("button", { name: "Remove logo" }).click();
  await expect(editor.locator("img.agentAvatar")).toHaveCount(0);
  await expect(editor.getByRole("button", { name: "Add logo" })).toBeFocused();
});

for (const { width, motion } of [{ width: 1440, motion: "no-preference" }, { width: 390, motion: "reduce" }] as const) {
  test(`logo changes keep the editor geometry and focus steady at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/#/connections");
    await page.locator(".agentEditorToggle").click();
    const editor = page.getByRole("form", { name: "Create Chaser" });
    const field = editor.locator(".agentImageField");
    const preview = field.locator(".agentLogoPreview");
    const submit = editor.getByRole("button", { name: "Create Chaser", exact: true });
    await editor.evaluate(async form => {
      await document.fonts.ready;
      await Promise.all(form.closest(".agentReveal")!.getAnimations().map(animation => animation.finished));
    });
    const geometry = () => page.locator(".agentEditorToggle, .agentBasics input:not([type=file]), .agentImageField > span, .agentLogoChoose, .agentEditorFooter")
      .evaluateAll(elements => elements.map(element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height, scrollTop: element.closest(".homeShell .work")!.scrollTop };
      }));
    const original = await geometry();
    const upload = async (action: string, color: string) => {
      const data = await page.evaluate(fill => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;
        context.fillStyle = fill;
        context.fillRect(0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/png").split(",")[1];
      }, color);
      const chooser = page.waitForEvent("filechooser");
      await field.getByRole("button", { name: action }).click();
      await (await chooser).setFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") });
    };
    await expect(field.getByRole("button", { name: "Remove logo" })).toHaveCount(0);
    await upload("Add logo", "#633e54");
    await expect(preview).toHaveCSS("opacity", "1");
    const firstImage = await preview.locator("img").getAttribute("src");
    expect(await geometry()).toEqual(original);
    await expect(submit).toHaveCSS("opacity", "1");
    await upload("Replace logo", "#327064");
    await expect(preview.locator("img")).not.toHaveAttribute("src", firstImage!);
    expect(await geometry()).toEqual(original);

    await field.getByRole("button", { name: "Remove logo" }).click();
    await expect(field.getByRole("button", { name: "Add logo" })).toBeFocused();
    await expect(field.getByRole("button", { name: "Remove logo" })).toHaveCount(0);
    await expect(preview).toHaveCSS("opacity", "0");
    expect(await geometry()).toEqual(original);
  });
}

test("a delegated admin can edit and delete a saved agent while unrelated agents stay private", async ({ page }) => {
  await page.addInitScript(() => {
    const key = "tact:preview-agents:v1";
    if (sessionStorage.getItem(key)) return;
    const connection = { id: "external", name: "Example MCP", endpoint: "https://example.test/mcp" };
    const common = { creator: "another-account", creatorUpn: "alice@example.test", connection, endpoint: "", policies: {}, revision: 1 };
    sessionStorage.setItem(key, JSON.stringify([
      { ...common, id: "granted", name: "Shared assistant", admins: [{ type: "user", value: "charlie" }] },
      { ...common, id: "private", name: "Private assistant", admins: [null] },
    ]));
  });
  await page.goto("/#/connections");
  await expect(page.getByText("Private assistant", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Edit Chaser Shared assistant", exact: true }).click();
  const editor = page.getByRole("form", { name: "Edit Chaser", exact: true });
  await editor.getByRole("button", { name: "Chaser admins" }).click();
  await expect(editor.locator(".agentCreator")).toContainText("alice@example.test");
  await expect(editor.locator(".agentCreator")).toContainText("Creator");
  await expect(editor.getByRole("button", { name: "Add admin" })).toHaveCount(0);
  await expect(editor.locator(".agentGrants button")).toHaveCount(0);
  await expect(editor.getByRole("textbox", { name: "MCP endpoint" })).toHaveValue("https://example.test/mcp");
  await editor.getByRole("textbox", { name: "Chaser name" }).fill("Shared office assistant");
  await editor.getByRole("button", { name: "Save Chaser", exact: true }).click();
  await page.getByRole("button", { name: "Delete Chaser Shared office assistant", exact: true }).click();
  await page.getByRole("dialog", { name: "Delete Chaser", exact: true })
    .getByRole("button", { name: "Delete Chaser", exact: true }).click();
  await expect(page.getByText("Shared office assistant", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Shared assistant", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Shared office assistant", { exact: true })).toHaveCount(0);
  const records = await page.evaluate(() => JSON.parse(sessionStorage.getItem("tact:preview-agents:v2")!).rows);
  expect(records.map((record: { id: string }) => record.id)).toEqual(["private"]);
});

test("tool selection uses a marker and dark-mode hover emphasizes the glyph without a fill", async ({ page }) => {
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance: "dark", revision: 0 },
  }));
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await editor.getByRole("button", { name: "Tool policies", exact: true }).click();
  const current = editor.getByRole("button", { name: "list_offices", exact: true });
  const other = editor.getByRole("button", { name: "lookup_office", exact: true });
  await expect(current).toHaveAttribute("aria-current", "true");
  const currentRow = current.locator("..");
  await expect(currentRow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  expect(await currentRow.evaluate(row => getComputedStyle(row, "::before").inlineSize)).toBe("2px");
  await other.hover();
  await expect(other).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(other.locator("svg")).toHaveCSS("stroke-width", "2.55px");
  await other.click();
  await expect(other).toHaveAttribute("aria-current", "true");
  await expect(editor.getByRole("region", { name: "lookup_office" })).toBeVisible();
  await expect(other).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("the Office Directory exposes ten tools across two clearly numbered pages", async ({ page }) => {
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await editor.getByRole("button", { name: "Tool policies", exact: true }).click();
  const counter = editor.getByRole("status");
  const next = editor.getByRole("button", { name: "Next tools", exact: true });
  const previous = editor.getByRole("button", { name: "Previous tools", exact: true });
  await expect(counter).toHaveText("1–5 of 10");
  await expect(previous).toBeDisabled();
  await expect(editor.locator(".agentPolicyRow")).toHaveCount(5);
  await next.click();
  await expect(counter).toHaveText("6–10 of 10");
  await expect(editor.locator(".agentPolicyRow")).toHaveCount(5);
  await expect(next).toBeDisabled();
  await editor.getByRole("button", { name: "get_reception_contact", exact: true }).click();
  await expect(editor.getByRole("region", { name: "get_reception_contact" })).toBeVisible();
  const enable = editor.getByRole("button", { name: "Enable get_reception_contact" });
  await expect(enable).toHaveAttribute("aria-pressed", "true");
  await enable.click();
  await expect(enable).toHaveAttribute("aria-pressed", "false");
  await previous.click();
  await next.click();
  await expect(enable).toHaveAttribute("aria-pressed", "false");
});

test("expanded Chaser admins aligns its dividers and centers each address", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("button", { name: "Chaser admins" }).click();
  await expect(editor.locator(".agentGrants li").first()).toHaveText(/charlie.*Creator/i);
  await expect(editor.locator(".agentCreator button")).toHaveCount(0);
  await editor.getByRole("textbox", { name: "User or group email" }).fill("admin@example.com");
  await editor.getByRole("button", { name: "Add admin" }).click();
  await editor.getByRole("textbox", { name: "User or group email" }).fill("second@example.com");
  await editor.getByRole("button", { name: "Add admin" }).click();
  await editor.locator(".agentEditorBody").evaluate(body => {
    body.scrollTo({ top: body.scrollHeight, behavior: "instant" });
  });
  const layout = await editor.evaluate(form => {
    const bounds = (selector: string) => form.querySelector(selector)!.getBoundingClientRect();
    const field = bounds(".agentGrant");
    const input = bounds(".agentGrant input");
    const list = bounds(".agentGrants");
    const footer = bounds(".agentEditorFooter");
    return {
      starts: [field.x, list.x, footer.x, bounds(".agentAdminsBody").x],
      fieldToList: list.top - input.bottom,
      rows: [...form.querySelectorAll(".agentGrants li")].map(row => {
        const frame = row.getBoundingClientRect();
        const label = row.querySelector("bdi")!.getBoundingClientRect();
        return [label.top - frame.top, frame.bottom - label.bottom];
      }),
      listToFooter: footer.top - list.bottom,
    };
  });
  expect(new Set(layout.starts).size).toBe(1);
  expect(layout.fieldToList).toBe(12);
  expect(Math.abs(layout.listToFooter)).toBeLessThanOrEqual(1);
  for (const [above, below] of layout.rows) expect(Math.abs(above - below)).toBeLessThanOrEqual(1);

  const firstRemove = editor.getByRole("button", { name: "Remove admin admin@example.com" });
  const secondRemove = editor.getByRole("button", { name: "Remove admin second@example.com" });
  const icon = firstRemove.locator("svg");
  await expect(firstRemove).toHaveText("");
  await expect(icon).toHaveClass(/lucide-trash-2/);
  await expect(firstRemove).toHaveCSS("width", "40px");
  const [row, mark] = await Promise.all([firstRemove.locator("..").boundingBox(), icon.boundingBox()]);
  expect(Math.abs(mark!.y + mark!.height / 2 - (row!.y + row!.height / 2))).toBeLessThanOrEqual(1);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await firstRemove.hover();
  await expect(firstRemove).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(icon).toHaveCSS("transition-property", /scale/);
  await firstRemove.click();
  await expect(firstRemove).toHaveCount(0);
  await expect(secondRemove).toBeFocused();
  await secondRemove.press("Enter");
  await expect(editor.getByRole("textbox", { name: "User or group email" })).toBeFocused();
});

test("compact admin pages align with tool pages and show the creator once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await editor.getByRole("button", { name: "Tool policies", exact: true }).click();
  const toolRange = editor.locator(".agentPolicyNavigation").getByRole("status");
  await expect(toolRange).toHaveText("1–5 of 10");
  await editor.getByRole("button", { name: "Chaser admins" }).click();
  const admins = editor.locator(".agentAdminsBody");
  const email = admins.getByRole("textbox", { name: "User or group email" });
  const rows = admins.locator(".agentGrants li");
  const range = admins.getByRole("status");
  const previous = admins.getByRole("button", { name: "Previous admins" });
  const next = admins.getByRole("button", { name: "Next admins" });

  for (let number = 1; number <= 5; number++) {
    await email.fill(`admin${number}@example.test`);
    await email.press("Enter");
  }
  await expect(range).toHaveText("6–6 of 6");
  await expect(rows).toHaveCount(1);
  await expect(admins.locator(".agentCreator")).toHaveCount(0);
  await expect(rows.first()).toHaveText("admin5@example.test");
  await expect(next).toBeDisabled();
  const pagerTop = async () => (await range.boundingBox())!.y - (await toolRange.boundingBox())!.y;
  const shortPage = await pagerTop();
  expect(Math.abs(shortPage)).toBeLessThanOrEqual(3);

  await email.fill("admin1@example.test");
  await email.press("Enter");
  await expect(admins.getByRole("alert")).toBeVisible();
  await email.clear();

  await previous.click();
  await expect(range).toHaveText("1–5 of 6");
  await expect(rows).toHaveCount(5);
  await expect(rows.first()).toHaveText(/charlie.*Creator/i);
  await expect(rows.last()).toHaveText("admin4@example.test");
  const rowHeights = await rows.evaluateAll(items => items.map(item => item.getBoundingClientRect().height));
  expect(new Set(rowHeights).size).toBe(1);
  expect(rowHeights[0]).toBeLessThanOrEqual(32);
  await expect(previous).toBeDisabled();
  expect(await pagerTop()).toBeCloseTo(shortPage, 0);

  await next.click();
  await admins.getByRole("button", { name: "Remove admin admin5@example.test" }).click();
  await expect(range).toHaveCount(0);
  await expect(rows.last()).toHaveText("admin4@example.test");
  await expect(email).toBeFocused();
});

test("duplicate admin validation uses the theme error color", async ({ page }) => {
  let appearance = "light";
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance, revision: 0 },
  }));
  for (const [theme, color] of [["light", "rgb(128, 72, 86)"], ["dark", "rgb(239, 180, 181)"]]) {
    appearance = theme;
    await page.goto("/#/connections");
    await page.reload();
    await page.locator(".agentEditorToggle").click();
    const editor = page.locator(".agentEditor");
    await editor.getByRole("button", { name: "Chaser admins" }).click();
    const email = editor.getByRole("textbox", { name: "User or group email" });
    const add = editor.getByRole("button", { name: "Add admin" });
    await email.fill("admin@example.test");
    await add.click();
    await email.fill("admin@example.test");
    await add.click();
    const alert = editor.getByRole("alert");
    await expect(alert).toHaveText("Enter an email address that isn’t already listed.");
    await expect(alert).toHaveCSS("color", color);
  }
});

test("the editor builds tool policies from the discovery response", async ({ page }) => {
  await page.route("**/v1/mcp-connections/check", route => route.fulfill({
    json: { status: "ready", tools: [{ name: "new_directory_tool", _meta: { timeout: 17, evidence: true } }] },
  }));
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await editor.getByRole("button", { name: "Tool policies", exact: true }).click();
  await expect(editor.getByRole("button", { name: "new_directory_tool", exact: true })).toBeVisible();
  await expect(editor.getByRole("button", { name: "list_offices", exact: true })).toHaveCount(0);
  const tool = editor.getByRole("region", { name: "new_directory_tool" });
  await expect(tool.getByRole("spinbutton", { name: "Timeout (seconds)" })).toHaveValue("17");
  await expect(tool.getByRole("switch", { name: "Use as evidence" })).toBeChecked();
  await expect(tool.getByRole("switch", { name: "Require approval" })).toBeChecked();
});
