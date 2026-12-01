import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../../../../coverage/fixture";
import { snapshot } from "../../../support/control-snapshot";
import { repositoryPath } from "../../../../paths";

async function showResponse(page: Page, language: string, appearance: string) {
  const content = "Piranesi is available at the West branch.";
  const thread = {
    ...snapshot("stopped", null),
    run: null,
    queue: [],
    messages: [
      {
        id: "question",
        role: "user",
        content: "Check availability and email me.",
      },
      {
        id: "reply",
        role: "assistant",
        content,
        decision: "rejected",
        progress: [
          "Working on your request.",
          "Using the bookstore tool search_books.",
          "Working on your request.",
          "Using the bookstore tool get_book.",
          "Using the bookstore tool get_inventory.",
          "Using the bookstore tool get_inventory.",
          "Using the bookstore tool get_inventory.",
          "Working on your request.",
          "Using the bookstore tool inventory_evidence.",
          "Using the bookstore tool inventory_evidence.",
        ],
        result: {
          sections: [{ order: 1, content, evidences: [] }],
          unresolved: [
            {
              point: "Email the inventory",
              why_it_matters: "Requires mail access.",
            },
          ],
        },
      },
    ],
  };
  await page.route(
    (url) => url.pathname === "/v1/threads",
    (route) => route.fulfill({ json: { threads: [thread] } }),
  );
  await page.route(
    (url) => url.pathname === "/v1/threads/" + thread.id,
    (route) => route.fulfill({ json: thread }),
  );
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({ json: { language, appearance, revision: 0 } }),
  );
  await page.goto("/#chat/" + thread.id);
}

async function frame(button: Locator) {
  return button.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      border: style.borderTop,
      height: element.getBoundingClientRect().height,
    };
  });
}

for (const [lang, theme] of [
  ["en", "light"],
  ["he", "dark"],
]) {
  test(`response tools use an outlined pair and directional disclosure in ${lang} ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: lang === "en" ? 1000 : 390,
      height: 800,
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await showResponse(page, lang, theme);
    const response = page.locator(".assistantResponse");
    const activity = response.locator(".activityToggle");
    const unresolved = response.locator(".unresolvedTrigger");
    for (const button of [activity, unresolved]) {
      await expect(button).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(button).toHaveCSS("border-top-style", "solid");
    }
    expect(await frame(activity)).toEqual(await frame(unresolved));
    const action = await activity.boundingBox();
    const answer = await response.locator(".answer").boundingBox();
    const gap = answer!.y - (action!.y + action!.height);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(16);
    const chevron = activity.locator("svg").last();
    await expect(chevron).toHaveClass(/lucide-chevron-right/);
    const initial = await chevron.evaluate(
      (element) => getComputedStyle(element).transform,
    );
    await response.screenshot({
      path: repositoryPath(`.artifacts/response-tools/${lang}-${theme}.png`),
    });
    await activity.click();
    await expect(activity).toHaveAttribute("aria-expanded", "true");
    await expect(chevron).toHaveCSS("transform", "matrix(0, 1, -1, 0, 0, 0)");
    const history = response.locator(".activityFlow");
    await expect(history.locator("li")).toHaveCount(4);
    await expect(history.locator("li").nth(2)).toContainText(lang === "en" ? "3 calls" : "3 קריאות");
    await expect(history).not.toContainText(/get_inventory|Working on your request/);
    await expect(history.locator(".activityDecision")).toBeVisible();
    await response.screenshot({
      path: repositoryPath(`.artifacts/response-tools/expanded-${lang}-${theme}.png`),
    });
    await activity.click();
    await expect(chevron).toHaveCSS("transform", initial);
  });
}
