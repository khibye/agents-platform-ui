import { createHash } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../../coverage/fixture";
import { configurePersonalHeaders } from "./connections/helpers/personal-auth";

test.use({ launchOptions: {
  executablePath: process.env.TACT_CHROMIUM ?? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  ignoreDefaultArgs: ["--hide-scrollbars"],
} });

function emptyRegisteredAgents(page: Page) {
  return page.route("**/v1/mcp-connections", route => route.fulfill({ json: { connections: [] } }));
}

test("one agent editor validates the MCP endpoint without contacting it", async ({ page }) => {
  const contacted: string[] = [];
  await page.route("https://preview-mcp.example.com/**", route => {
    contacted.push(route.request().url());
    return route.abort();
  });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance: "dark", revision: 0 },
  }));
  await page.goto("/#/connections");
  const create = page.locator(".agentEditorToggle");
  await expect(page.getByRole("button", { name: "Create Chaser", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Add MCP", exact: true })).toHaveCount(0);
  await expect(page.getByText("Bookstore", { exact: true })).toBeVisible();
  await expect(create).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await create.click();
  const dialog = page.getByRole("form", { name: "Create Chaser", exact: true });
  const name = dialog.getByRole("textbox", { name: "Chaser name" });
  const endpoint = dialog.getByRole("textbox", { name: "MCP endpoint" });
  await expect(dialog.getByRole("textbox", { name: /MCP/ })).toHaveCount(1);
  await expect(dialog.getByLabel("MCP connection")).toHaveCount(0);
  const nameBounds = await name.boundingBox();
  expect(await endpoint.boundingBox()).toMatchObject({ y: nameBounds!.y, width: nameBounds!.width });
  await expect(name).toBeFocused();
  await expect(name).toHaveCSS("outline-style", "none");
  const restingBorder = await endpoint.evaluate(input => getComputedStyle(input).borderColor);
  await expect(name).not.toHaveCSS("border-color", restingBorder);
  await page.keyboard.press("Tab");
  await expect(endpoint).toBeFocused();
  await expect(endpoint).toHaveCSS("outline-style", "none");
  await expect(endpoint).not.toHaveCSS("border-color", restingBorder);
  await name.fill("Orders");
  const submit = dialog.getByRole("button", { name: "Create Chaser", exact: true });
  const cancel = dialog.getByRole("button", { name: "Cancel", exact: true }).filter({ hasText: "Cancel" });
  await expect(submit).toHaveCSS("border-radius", "8px");
  await expect(submit).toHaveCSS("background-image", /linear-gradient/);
  await expect(submit.locator("svg.lucide-plus")).toHaveAttribute("aria-hidden", "true");
  await expect(cancel).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const submitFill = await submit.evaluate(button => getComputedStyle(button).backgroundColor);
  await submit.hover();
  await expect(submit).not.toHaveCSS("background-color", submitFill);
  await expect(submit).toHaveCSS("background-image", /linear-gradient/);
  await expect(submit).toHaveCSS("transform", "none");
  for (const invalid of [
    "http://preview-mcp.example.com/mcp",
    "https://preview-mcp.example.com/mcp?",
    "https://preview-mcp.example.com/mcp#",
  ]) {
    await endpoint.fill(invalid);
    await submit.click();
    await expect(endpoint).toBeFocused();
    await expect(endpoint).toHaveAttribute("aria-invalid", "true");
    await expect(dialog.getByRole("alert")).toContainText("HTTP with localhost");
  }

  await expect(name).toHaveValue("Orders");
  const url = "https://preview-mcp.example.com/mcp";
  await configurePersonalHeaders(dialog);
  await endpoint.fill(url);
  await submit.click();
  await expect(dialog).toBeHidden();
  await expect(create).toBeFocused();
  const row = page.getByRole("listitem").filter({ hasText: "Orders" });
  await expect(row).toContainText(url);
  await page.reload();
  await expect(row.getByRole("button", { name: "Edit Chaser Orders" })).toBeVisible();
  await expect(row.getByRole("link")).toHaveCount(0);

  await page.getByRole("link", { name: "Workspace", exact: true }).click();
  await page.getByRole("button", { name: /^Start a chat/ }).click();
  const picker = page.getByRole("dialog", { name: "Chaser directory" });
  await expect(picker.getByRole("button", { name: /Bookstore/ })).toBeVisible();
  await expect(picker.getByRole("button", { name: /Orders/ })).toBeDisabled();
  expect(contacted).toEqual([]);
});

test("the local preview accepts a loopback HTTP MCP without calling its tools", async ({ page }) => {
  const requests: string[] = [];
  const url = "http://127.0.0.1:5180/mcp";
  await page.route(url, route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const dialog = page.getByRole("form", { name: "Create Chaser", exact: true });
  await dialog.getByRole("textbox", { name: "Chaser name" }).fill("Office Directory");
  await dialog.getByRole("textbox", { name: "MCP endpoint" }).fill(url);
  await dialog.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Office Directory" });
  await expect(row).toContainText(url);
  await page.getByRole("link", { name: "Workspace", exact: true }).click();
  await page.getByRole("button", { name: /^Start a chat/ }).click();
  const directory = page.getByRole("dialog", { name: "Chaser directory" });
  await expect(directory.getByText("Office Directory", { exact: true })).toBeVisible();
  await expect(directory.getByRole("button", { name: /^Office Directory/ })).toBeEnabled();
  expect(requests).toEqual([]);
});

test("the Hebrew agent editor fits at 320px and returns focus on Escape", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "he", appearance: "light", revision: 0 },
  }));
  await page.goto("/#/connections");
  const create = page.getByRole("button", { name: "יצירת צ׳ייסר", exact: true });
  await create.press("Enter");
  const dialog = page.getByRole("form", { name: "יצירת צ׳ייסר", exact: true });
  const endpoint = dialog.getByRole("textbox", { name: "כתובת MCP", exact: true });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(endpoint).toHaveAttribute("dir", "ltr");
  const box = await dialog.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  await endpoint.fill("http://localhost:8103/mcp");
  await dialog.locator(".agentEditorBody").evaluate(body => {
    body.scrollTo({ top: body.scrollHeight, behavior: "instant" });
  });
  const spacing = await dialog.evaluate(form => {
    const top = form.querySelector(".agentSettings")!.getBoundingClientRect().top;
    const first = form.querySelector(".agentDisclosure")!.getBoundingClientRect();
    const last = form.querySelector(".agentSettings:last-child .agentDisclosure")!.getBoundingClientRect();
    const footer = form.querySelector(".agentEditorFooter")!.getBoundingClientRect().top;
    return [first.y + first.height / 2 - top, footer - (last.y + last.height / 2)];
  });
  expect(Math.abs(spacing[0] - spacing[1])).toBeLessThanOrEqual(2);
  await dialog.getByRole("button", { name: "מדיניות כלים", exact: true }).click();
  await dialog.getByRole("button", { name: "reserve_book", exact: true }).click();
  await expect(dialog.getByRole("region", { name: "reserve_book" })).toBeVisible();
  expect(await dialog.locator(".agentPolicyLayout").evaluate(element => {
    const [index, panel] = [...element.children].map(child => child.getBoundingClientRect());
    return panel.top >= index.bottom;
  })).toBe(true);
  expect(await page.locator("html").evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(create).toBeFocused();
});

test("an existing standalone MCP preview becomes an editable agent without being recreated", async ({ page }) => {
  const subject = "org:" + createHash("sha256").update("charlie").digest("hex").slice(0, 32);
  await page.addInitScript(storageKey => {
    if (!sessionStorage.getItem(storageKey)) {
      sessionStorage.setItem(storageKey, JSON.stringify([{
        id: "existing-registration",
        name: "Previous Office Directory",
        endpoint: "http://127.0.0.1:5180/mcp",
        readyAt: Date.now() - 1000,
      }]));
    }
  }, `tact:mcp-preview:${encodeURIComponent(subject)}`);

  await page.goto("/#/connections");
  const row = page.getByRole("listitem").filter({ hasText: "Previous Office Directory" });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Edit Chaser Previous Office Directory", exact: true }).click();
  const dialog = page.getByRole("form", { name: "Edit Chaser", exact: true });
  await expect(dialog.getByRole("textbox", { name: "MCP endpoint", exact: true })).toHaveValue("http://127.0.0.1:5180/mcp");
  await dialog.getByRole("textbox", { name: "Chaser name", exact: true }).fill("Edited Office Directory");
  await dialog.getByRole("button", { name: "Save Chaser", exact: true }).click();
  await page.reload();
  const edited = page.getByRole("listitem").filter({ hasText: "Edited Office Directory" });
  await expect(row).toHaveCount(0);
  await expect(edited).toHaveCount(1);
  await edited.getByRole("button", { name: "Delete Chaser Edited Office Directory", exact: true }).click();
  await page.getByRole("dialog", { name: "Delete Chaser", exact: true })
    .getByRole("button", { name: "Delete Chaser", exact: true }).click();
  await page.reload();
  await expect(row).toHaveCount(0);
  await expect(edited).toHaveCount(0);
});

test("the inline editor and its sections reveal and collapse without trapping focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#/connections");
  const trigger = page.locator(".agentEditorToggle");
  const surface = page.locator(".agentEditorSection > .agentReveal");
  const chevron = trigger.locator(".lucide-chevron-down");
  const cross = trigger.locator(".lucide-x");
  const animate = (element: Element) => element.getAnimations().some(
    animation => animation instanceof CSSTransition && animation.transitionProperty === "grid-template-rows",
  );
  await expect(page.locator(".connectionsHeading").getByRole("button")).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName("Create Chaser");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toHaveAttribute("aria-controls", (await surface.getAttribute("id"))!);
  await expect(chevron).toHaveCSS("opacity", "1");
  await expect(cross).toHaveCSS("opacity", "0");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  expect(await surface.evaluate(animate)).toBe(true);
  const editor = surface.getByRole("form", { name: "Create Chaser" });
  await expect(editor.getByRole("textbox", { name: "Chaser name" })).toBeFocused();
  const admins = editor.getByRole("button", { name: "Chaser admins", exact: true });
  await admins.click();
  const section = page.locator(".agentSettings .agentReveal").last();
  expect(await section.evaluate(animate)).toBe(true);
  await expect(editor.getByRole("textbox", { name: "User or group email" })).toBeVisible();
  await admins.click();
  await expect(section).toHaveAttribute("inert", "");
  expect(await section.evaluate(animate)).toBe(true);
  await expect(chevron).toHaveCSS("opacity", "0");
  await expect(cross).toHaveCSS("opacity", "1");
  await trigger.click();
  await expect(trigger).toBeFocused();
  expect(await surface.evaluate(animate)).toBe(true);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(editor).toHaveCount(0);
  await expect(chevron).toHaveCSS("opacity", "1");
});

test("the setup row stays anchored and the agent list follows the editor through intermediate frames", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#/connections");
  const toggle = page.locator(".agentEditorToggle");
  await page.locator(".connectionsPage").evaluate(async main => {
    await document.fonts.ready;
    await Promise.all(main.getAnimations().map(animation => animation.finished));
  });
  const animate = () => toggle.evaluate(async button => {
    const reveal = document.getElementById(button.getAttribute("aria-controls")!)!;
    const list = document.querySelector(".connectionList")!;
    const sample = () => ({
      height: reveal.getBoundingClientRect().height,
      top: button.getBoundingClientRect().top,
      list: list.getBoundingClientRect().top,
    });
    const samples = [sample()];
    (button as HTMLButtonElement).click();
    await new Promise(requestAnimationFrame);
    while (reveal.getAnimations().length) {
      samples.push(sample());
      await new Promise(requestAnimationFrame);
    }
    return [...samples, sample()];
  });
  for (const opening of [true, false]) {
    const frames = await animate();
    const first = frames[0];
    const last = frames.at(-1)!;
    expect(opening ? first.height : last.height).toBe(0);
    expect(opening ? last.height : first.height).toBeGreaterThan(100);
    const intermediate = frames.filter(frame => frame.height > 1 && frame.height < Math.max(first.height, last.height) - 1);
    expect(intermediate.length).toBeGreaterThan(6);
    for (const frame of frames) {
      expect(Math.abs(frame.top - first.top)).toBeLessThanOrEqual(1);
      expect(Math.abs(frame.list - first.list - (frame.height - first.height))).toBeLessThanOrEqual(1);
    }
  }
});

test.describe("touch editor", () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 520 } });

  test("opening avoids focusing the keyboard and a tall draft folds without a fast scroll", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await emptyRegisteredAgents(page);
    await page.goto("/#/connections");
    const toggle = page.locator(".agentEditorToggle");
    await toggle.tap();
    const editor = page.getByRole("form", { name: "Create Chaser" });
    await expect(editor.getByRole("textbox", { name: "Chaser name" })).not.toBeFocused();
    await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
    await editor.getByRole("button", { name: "Tool policies" }).tap();
    await expect(editor.getByRole("region", { name: "list_offices" })).toBeVisible();

    const cancel = editor.getByRole("button", { name: "Cancel" });
    await cancel.evaluate(async button => {
      const canvas = button.closest<HTMLElement>(".homeShell .work")!;
      const body = button.closest(".agentEditor")!.querySelector<HTMLElement>(".agentEditorBody")!;
      const reveal = document.querySelector(".agentEditorSection > .agentReveal")!;
      const nested = reveal.getAnimations({ subtree: true });
      await Promise.allSettled(nested.map(animation => animation.finished));
      body.scrollTo({ top: body.scrollHeight, behavior: "instant" });
      button.addEventListener("click", () => {
        const start = performance.now();
        const sampleFrame = (time: number) => [
          time, canvas.scrollTop, reveal.getBoundingClientRect().height, body.scrollTop,
        ];
        const samples = [sampleFrame(0)];
        const sample = () => {
          const time = performance.now() - start;
          samples.push(sampleFrame(time));
          if (time < 760) requestAnimationFrame(sample);
          else reveal.setAttribute("data-test-frames", JSON.stringify(samples));
        };
        requestAnimationFrame(sample);
      }, { capture: true, once: true });
    });
    await cancel.tap();
    const reveal = page.locator(".agentEditorSection > .agentReveal");
    await expect(reveal).toHaveAttribute("data-test-frames", /.+/);
    const samples: number[][] = JSON.parse((await reveal.getAttribute("data-test-frames"))!);
    expect(samples[0][3]).toBeGreaterThan(500);
    expect(samples[0][2]).toBeGreaterThan(150);
    expect(samples[0][2]).toBeLessThan(520);
    expect(samples.at(-1)?.slice(1, 3)).toEqual([0, 0]);
    const duration = samples.find(frame => frame[2] === 0)![0];
    expect(duration).toBeGreaterThan(300);
    expect(samples.filter(frame => frame[2] > 0 && frame[2] < samples[0][2]).length).toBeGreaterThan(4);
    for (const [index, [time, y]] of samples.slice(1).entries()) {
      const [previousTime, previousY] = samples[index];
      expect(Math.abs(y - previousY)).toBeLessThanOrEqual(5 * (time - previousTime) + 12);
    }
  });
});

test("the tool count stays in place while discovered policies expand", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release!: () => void;
  const response = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/v1/mcp-connections/check", async route => {
    await response;
    await route.fulfill({ json: { status: "ready", tools: Array.from({ length: 10 }, (_, index) => ({ name: `office_${index}` })) } });
  });
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  const tools = editor.getByRole("button", { name: "Tool policies" });
  const count = tools.locator(".agentDisclosureDetail");
  await tools.click();
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await expect(editor.getByRole("status")).toContainText(/Discovering|Loading/);
  await expect(count).toHaveCSS("opacity", "0");
  await editor.evaluate(async form => {
    const reveal = form.closest(".agentReveal");
    await Promise.allSettled((reveal?.getAnimations() ?? []).map(animation => animation.finished));
  });
  const before = await count.boundingBox();
  const results = editor.locator(".agentToolResults");
  await results.evaluate(element => {
    const frames: number[] = [];
    const observer = new MutationObserver(() => {
      if (element.getAttribute("data-open") !== "true") return;
      observer.disconnect();
      const sample = () => {
        frames.push(element.getBoundingClientRect().height);
        if (element.getAnimations().length) requestAnimationFrame(sample);
        else element.setAttribute("data-test-heights", JSON.stringify(frames));
      };
      requestAnimationFrame(sample);
    });
    observer.observe(element, { attributes: true, attributeFilter: ["data-open"] });
  });
  release();
  await expect(count).toHaveText("10 tools");
  await expect(count).toHaveCSS("opacity", "1");
  expect(await count.boundingBox()).toEqual(before);
  await expect(results).toHaveAttribute("data-test-heights", /.+/);
  const frames: number[] = JSON.parse((await results.getAttribute("data-test-heights"))!);
  const end = frames.at(-1)!;
  expect(end).toBeGreaterThan(150);
  expect(frames.filter(height => height > 1 && height < end - 1).length).toBeGreaterThan(4);
});

test("pasting an endpoint keeps the Create Chaser button steady while the count fades in", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release!: () => void;
  const response = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/v1/mcp-connections/check", async route => {
    await response;
    await route.fulfill({ json: { status: "ready", tools: Array.from({ length: 10 }, (_, index) => ({ name: `office_${index}` })) } });
  });
  await page.goto("/#/connections");
  await page.locator(".agentEditorToggle").click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  const submit = editor.getByRole("button", { name: "Create Chaser", exact: true });
  const count = editor.getByRole("button", { name: "Tool policies" }).locator(".agentDisclosureDetail");
  await editor.getByRole("textbox", { name: "Chaser name" }).fill("Draft");
  await editor.locator("xpath=../..").evaluate(async reveal => {
    await Promise.all(reveal.getAnimations().map(animation => animation.finished));
  });
  const measure = () => submit.evaluate(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    const { opacity, backgroundColor, backgroundImage, borderTopColor } = getComputedStyle(button);
    return { x, y, width, height, opacity, backgroundColor, backgroundImage, borderTopColor };
  });
  const before = await measure();
  const countBefore = await count.boundingBox();
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await expect(submit).toHaveAttribute("aria-busy", "true");
  await expect(submit).toBeDisabled();
  expect(await measure()).toEqual(before);
  await submit.hover();
  await expect(submit).toHaveCSS("background-color", before.backgroundColor);
  await expect(submit).toHaveCSS("background-image", before.backgroundImage);
  await expect(submit).toHaveCSS("border-top-color", before.borderTopColor);
  await page.mouse.move(0, 0);
  await editor.evaluate(form => (form as HTMLFormElement).requestSubmit());
  await expect(editor).toBeVisible();
  await count.evaluate(element => {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      const fade = element.getAnimations().find(
        animation => animation instanceof CSSTransition && animation.transitionProperty === "opacity",
      );
      if (!fade) return;
      fade.pause();
      fade.currentTime = 40;
      const initial = getComputedStyle(element).opacity;
      fade.currentTime = 140;
      const middle = getComputedStyle(element).opacity;
      element.setAttribute("data-test-opacity", JSON.stringify([initial, middle]));
      fade.finish();
    });
    observer.observe(element, { attributes: true, attributeFilter: ["data-visible"] });
  });
  release();
  await expect(count).toHaveText("10 tools");
  await expect(count).toHaveAttribute("data-test-opacity", /.+/);
  const [initial, middle] = JSON.parse((await count.getAttribute("data-test-opacity"))!).map(Number);
  expect(initial).toBeLessThan(.12);
  expect(middle).toBeCloseTo(.5, 1);
  await expect(submit).toBeEnabled();
  expect(await measure()).toEqual(before);
  expect(await count.boundingBox()).toEqual(countBefore);
});

test.describe("Tool policies with classic scrollbars", () => {
  for (const language of ["en", "he"]) {
    test(`expanding policies preserves page width and position (${language})`, async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 780 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.route("**/v1/preferences", route => route.fulfill({
        json: { language, appearance: "dark", revision: 0 },
      }));
      await emptyRegisteredAgents(page);
      await page.goto("/#/connections");
      await page.locator(".agentEditorToggle").click();
      await page.locator('.agentEditor input[type="url"]').fill("http://localhost:8103/mcp");
      await page.evaluate(() => document.fonts.ready);
      const canvas = page.locator(".homeShell .work");
      const body = page.locator(".agentEditorBody");
      const overflow = () => body.evaluate(node => node.scrollHeight - node.clientHeight);
      const horizontalGeometry = () => page.locator(".globalbar, .homeShell .work, .connectionsHeading, .agentEditor")
        .evaluateAll(elements => elements.map(element => {
          const { x, width } = element.getBoundingClientRect();
          return { x, width };
        }));
      const before = await horizontalGeometry();
      expect(await overflow()).toBe(0);
      const policy = page.getByRole("button", {
        name: language === "he" ? "מדיניות כלים" : "Tool policies", exact: true,
      });
      await policy.click();
      await expect(page.locator(".agentPolicyRow")).toHaveCount(5);
      expect(await overflow()).toBeGreaterThan(0);
      expect(await body.evaluate(node => node.offsetWidth - node.clientWidth)).toBeGreaterThan(0);
      expect(await canvas.evaluate(node => node.scrollHeight - node.clientHeight)).toBe(0);
      expect(await horizontalGeometry()).toEqual(before);
      await policy.click();
      expect(await horizontalGeometry()).toEqual(before);
    });
  }
});

test("a tall Create Chaser form scrolls between a stationary heading and footer", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 680 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance: "light", revision: 0 },
  }));
  await emptyRegisteredAgents(page);
  await page.goto("/#/connections");
  const trigger = page.locator(".agentEditorToggle");
  await trigger.click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  const policies = editor.getByRole("button", { name: "Tool policies" });
  await policies.click();
  await expect(editor.getByRole("region", { name: "list_offices" })).toBeVisible();

  const body = editor.locator(".agentEditorBody");
  const canvas = page.locator(".homeShell .work");
  const submit = editor.getByRole("button", { name: "Create Chaser" });
  await expect(trigger).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeInViewport({ ratio: 1 });
  const [heading, footer] = await Promise.all([trigger.boundingBox(), submit.boundingBox()]);
  await body.hover();
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => body.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  expect(await canvas.evaluate(node => node.scrollTop)).toBe(0);
  expect(await page.locator(".connectionList").evaluate(node => node.scrollHeight - node.clientHeight)).toBe(0);
  expect(await trigger.boundingBox()).toEqual(heading);
  expect(await submit.boundingBox()).toEqual(footer);
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  expect(await body.evaluate(node => node.scrollTop)).toBe(0);
});

for (const viewport of [{ width: 1024, height: 680 }, { width: 1024, height: 840 }, { width: 1440, height: 860 }]) {
  test(`switching authentication preserves editor width throughout the transition at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await emptyRegisteredAgents(page);
    await page.goto("/#/connections");
    await page.locator(".agentEditorToggle").click();
    const editor = page.getByRole("form", { name: "Create Chaser" });
    if (viewport.height !== 840) {
      await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
      await editor.getByRole("button", { name: "Tool policies" }).click();
      await expect(editor.getByRole("region", { name: "list_offices" })).toBeVisible();
    }
    await editor.getByRole("button", { name: "Authentication", exact: true }).click();
    const body = editor.locator(".agentEditorBody");
    await page.evaluate(() => document.fonts.ready);
    await editor.evaluate(async form => {
      await Promise.allSettled(form.closest(".agentReveal")!.getAnimations({ subtree: true })
        .filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
    });
    const overflow = () => body.evaluate(element => element.scrollHeight - element.clientHeight);
    if (viewport.height === 680) expect(await overflow()).toBeGreaterThan(0);
    if (viewport.height === 840) expect(await overflow()).toBe(0);
    for (const name of ["Personal credentials", "Organizational SSO"]) {
      const radio = editor.getByRole("radio", { name, exact: true });
      const samples = await radio.evaluate(async input => {
        const selectors = ".globalbar, .homeShell .work, .agentEditorToggle, .agentEditor, .agentEditorBody, .agentBasics, .agentAuthOptions, .agentEditorFooter";
        const bounds = () => [...document.querySelectorAll(selectors)]
          .filter(element => !element.closest(".agentAuthHeader"))
          .map(element => {
            const { x, width } = element.getBoundingClientRect();
            return [x, width, element.clientWidth, element.scrollLeft];
          });
        const samples = [bounds()];
        (input as HTMLInputElement).click();
        const start = performance.now();
        while (performance.now() - start < 420) {
          await new Promise(requestAnimationFrame);
          samples.push(bounds());
        }
        return samples;
      });
      await expect(radio).toBeChecked();
      if (viewport.height === 840) {
        if (name === "Personal credentials") expect(await overflow()).toBeGreaterThan(0);
        else expect(await overflow()).toBe(0);
      }
      expect(samples.length).toBeGreaterThan(6);
      for (const [index, sample] of samples.entries()) {
        expect(sample, `${name}, frame ${index}`).toEqual(samples[0]);
      }
    }
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`opening Tool policies and admins leaves scrolling under user control (${reducedMotion})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 540 });
    await page.emulateMedia({ reducedMotion });
    await emptyRegisteredAgents(page);
    await page.goto("/#/connections");
    const title = page.locator(".agentEditorToggle");
    await title.click();
    const editor = page.getByRole("form", { name: "Create Chaser" });
    const body = editor.locator(".agentEditorBody");
    await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
    await expect(editor.getByRole("button", { name: "Tool policies" })).toHaveText(/10 tools/);
    await editor.evaluate(async form => {
      await Promise.allSettled(form.closest(".agentReveal")!.getAnimations({ subtree: true })
        .filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
    });

    for (const name of ["Tool policies", "Chaser admins"]) {
      const trigger = editor.getByRole("button", { name, exact: true });
      await trigger.evaluate(element => {
        const button = element as HTMLButtonElement;
        const scrollport = button.closest(".agentEditorBody")!;
        const canvas = button.closest(".homeShell .work")!;
        button.scrollIntoView({ block: "nearest", behavior: "instant" });
        button.focus({ preventScroll: true });
        button.addEventListener("click", () => {
          const sample = () => [scrollport.scrollTop, canvas.scrollTop];
          const samples = [sample()];
          const start = performance.now();
          const next = () => {
            samples.push(sample());
            if (performance.now() - start < 720) requestAnimationFrame(next);
            else button.setAttribute("data-test-scroll-frames", JSON.stringify(samples));
          };
          requestAnimationFrame(next);
        }, { capture: true, once: true });
      });
      const heading = await title.boundingBox();
      const footer = await editor.locator(".agentEditorFooter").boundingBox();
      await trigger.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(trigger).toHaveAttribute("data-test-scroll-frames", /.+/);
      const samples: number[][] = JSON.parse((await trigger.getAttribute("data-test-scroll-frames"))!);
      for (const sample of samples) expect(sample).toEqual(samples[0]);
      expect(await title.boundingBox()).toEqual(heading);
      expect(await editor.locator(".agentEditorFooter").boundingBox()).toEqual(footer);
      await expect(body).toBeInViewport();
    }
  });
}

for (const [language, authentication, personal, header, admins, email, addAdmin] of [
  ["en", "Authentication", "Personal credentials", "Header name", "Chaser admins", "User or group email", "Add admin"],
  ["he", "אימות", "פרטי גישה אישיים", "שם הכותרת", "מנהלי הצ׳ייסר", "כתובת דוא״ל של משתמש או קבוצה", "הוספת מנהל"],
] as const) {
  test(`expanded credentials and admins never scroll horizontally (${language})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 680 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/v1/preferences", route => route.fulfill({
      json: { language, appearance: "dark", revision: 0 },
    }));
    await emptyRegisteredAgents(page);
    await page.goto("/#/connections");
    await page.locator(".agentEditorToggle").click();
    const editor = page.locator(".agentEditor");
    await editor.getByRole("button", { name: authentication, exact: true }).click();
    await editor.getByRole("radio", { name: personal, exact: true }).check();
    await expect(editor.getByRole("textbox", { name: header, exact: true })).toBeVisible();
    await editor.getByRole("button", { name: admins, exact: true }).click();
    await editor.getByRole("textbox", { name: email, exact: true }).fill(`${"long-admin-name-".repeat(3)}@example.com`);
    await editor.getByRole("button", { name: addAdmin, exact: true }).click();
    await page.evaluate(() => document.fonts.ready);

    const body = editor.locator(".agentEditorBody");
    const controls = ".agentAuthHeader :is(input:not([type=radio]), textarea, .agentAuthOptions), .agentGrant :is(input, button)";
    await expect(body.locator(controls)).toHaveCount(6);
    for (const width of [320, 390, 560, 768, 820, 821, 1024, 1440]) {
      await page.setViewportSize({ width, height: 680 });
      const geometry = await body.evaluate((element, selector) => {
        const { left } = element.getBoundingClientRect();
        const visibleLeft = left + element.clientLeft;
        const visibleRight = visibleLeft + element.clientWidth;
        return {
          overflow: element.scrollWidth - element.clientWidth,
          documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
          outside: [...element.querySelectorAll(selector)].filter(control => {
            const { left, right } = control.getBoundingClientRect();
            return left < visibleLeft - 1 || right > visibleRight + 1;
          }).map(control => control.className || control.getAttribute("name") || control.tagName),
        };
      }, controls);
      expect(geometry, `viewport at ${width}px`).toEqual({ overflow: 0, documentOverflow: 0, outside: [] });
    }
  });
}

test("closing Tool policies near the bottom settles within the shrinking form body", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 680 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  const toggle = editor.getByRole("button", { name: "Tool policies", exact: true });
  await toggle.click();
  await expect(editor.getByRole("region", { name: "list_offices" })).toBeVisible();

  const frames = await toggle.evaluate(async button => {
    const body = button.closest<HTMLElement>(".agentEditorBody")!;
    const region = document.getElementById(button.getAttribute("aria-controls")!)!;
    await Promise.all(region.getAnimations().map(animation => animation.finished));
    body.scrollTo({ top: body.scrollHeight, behavior: "instant" });
    await new Promise(requestAnimationFrame);
    const initialScroll = body.scrollTop;
    const height = region.getBoundingClientRect().height;
    const sample = (elapsed: number) => ({
      elapsed, y: body.scrollTop, height: region.getBoundingClientRect().height,
      maxScroll: body.scrollHeight - body.clientHeight,
      opacity: getComputedStyle(region).opacity,
    });
    const first = sample(0);
    const start = performance.now();
    (button as HTMLButtonElement).click();
    const samples = [first];
    while (performance.now() - start < 440) {
      await new Promise(requestAnimationFrame);
      samples.push(sample(performance.now() - start));
    }
    return { initialScroll, height, samples };
  });

  expect(frames.initialScroll).toBeGreaterThan(0);
  const moving = frames.samples.filter(frame => frame.height > 0 && frame.height < frames.height);
  expect(moving.length).toBeGreaterThan(4);
  expect(moving[0].height).toBeGreaterThan(frames.height * .8);
  for (const frame of frames.samples) {
    expect(frame.opacity).toBe("1");
    expect(Math.abs(frame.y - Math.min(frames.initialScroll, frame.maxScroll))).toBeLessThanOrEqual(2);
  }
  expect(frames.samples.at(-1)?.height).toBe(0);
});

test("the wide editor fits expanded policies and admins in the desktop viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/v1/preferences", route => route.fulfill({
    json: { language: "en", appearance: "light", revision: 0 },
  }));
  await emptyRegisteredAgents(page);
  await page.goto("/#/connections");
  await page.getByRole("button", { name: "Create Chaser", exact: true }).click();
  const editor = page.getByRole("form", { name: "Create Chaser" });
  const surface = page.locator(".agentEditorSection");
  await expect(surface).toHaveCSS("background-image", /^radial-gradient\(.*radial-gradient\(/);
  await expect(surface).toHaveCSS("background-color", "rgb(255, 249, 244)");
  const policies = editor.getByRole("button", { name: "Tool policies", exact: true });
  const admins = editor.getByRole("button", { name: "Chaser admins" });
  await policies.click();
  await expect(editor.getByRole("status")).toHaveText("Enter an MCP endpoint to see its tools.");
  await policies.click();
  const before = await admins.boundingBox();
  await editor.getByRole("textbox", { name: "MCP endpoint" }).fill("http://127.0.0.1:5180/mcp");
  await expect(policies).toHaveText(/10 tools/);
  expect(await admins.boundingBox()).toEqual(before);
  await policies.click();
  await expect(editor.getByRole("region", { name: "list_offices" })).toBeVisible();
  await admins.click();
  await editor.getByRole("textbox", { name: "User or group email" }).fill("admin@example.com");
  await editor.getByRole("button", { name: "Add admin" }).click();
  await page.evaluate(() => document.fonts.ready);

  const [left, right, box] = await Promise.all([policies.boundingBox(), admins.boundingBox(), editor.boundingBox()]);
  expect(box!.width).toBeGreaterThan(1000);
  expect(left!.y).toBe(right!.y);
  expect(right!.x).toBeGreaterThan(left!.x + left!.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(860);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await page.locator(".homeShell .work").evaluate(node => node.scrollHeight - node.clientHeight)).toBe(0);

  const gradient = await surface.evaluate(node => getComputedStyle(node).backgroundImage);
  await page.goto("/#/orchestration");
  await expect(page.locator(".orchestrationMap")).toHaveCSS("background-image", gradient);
});
