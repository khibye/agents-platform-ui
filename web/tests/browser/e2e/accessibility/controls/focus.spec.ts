import { expect, test } from "../../../../coverage/fixture";
import {
  review,
  showCandidate,
  snapshot,
} from "../../support/control-snapshot";

for (const appearance of ["light", "dark"]) {
  const ring =
    appearance === "light" ? "rgb(116, 83, 106)" : "rgb(197, 160, 188)";
  test(`Search, composer and dialog keyboard focus use the plum palette in ${appearance}`, async ({
    page,
  }) => {
    await showCandidate(page, snapshot("stopped", null), {
      language: "en",
      appearance,
    });
    const sidebar = page.getByRole("complementary", {
      name: "History",
      exact: true,
    });
    const search = sidebar.getByRole("button", { name: "Search", exact: true });
    await search.click();
    const field = sidebar.locator(".localSearch input");
    await expect(field).toBeFocused();
    await expect(sidebar.locator(".localSearch")).not.toHaveCSS(
      "outline-style",
      "solid",
    );
    await field.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(field).toBeFocused();
    await expect(sidebar.locator(".localSearch")).toHaveCSS(
      "outline-color",
      ring,
    );
    await expect(sidebar.locator(".localSearch")).toHaveCSS(
      "outline-style",
      "solid",
    );
    await field.press("Escape");
    await expect(search).toBeFocused();
    await expect(search).not.toHaveCSS("outline-style", "solid");

    const textarea = page.locator(".writingDesk textarea:not([aria-hidden])");
    await textarea.focus();
    await textarea.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(textarea).toBeFocused();
    await expect(page.locator(".writingDesk")).toHaveCSS("outline-color", ring);
    await expect(page.locator(".writingDesk")).toHaveCSS(
      "outline-width",
      "2px",
    );
    await sidebar
      .getByRole("button", { name: "New chat", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "New chat", exact: true }),
    ).toBeFocused();
    const close = dialog.getByRole("button", { name: "Close", exact: true });
    await expect(close).not.toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("outline-style", "solid");
    await expect(close).toHaveCSS("outline-color", ring);
    await close.click();
    await expect(dialog).toHaveCount(0);
    await page
      .getByRole("button", { name: "Preferences", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Preferences", exact: true }),
    ).not.toHaveCSS("outline-style", "solid");
  });

  test(`custom approval editors retain a visible plum focus boundary in ${appearance}`, async ({
    page,
  }) => {
    await showCandidate(
      page,
      snapshot(
        "approval",
        review([
          {
            name: "update_profile",
            description: "Review profile changes",
            args: { profile: { display_name: "Charlie", notifications: true } },
          },
        ]),
      ),
      { language: "en", appearance },
    );
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    const editor = page.locator(".proposal .cm-content[contenteditable=true]");
    await expect(editor).toBeVisible();
    await editor.focus();
    await expect(editor).toBeFocused();
    await page.locator(".approvalCode .jsonToolbar button").last().focus();
    await page.keyboard.press("Tab");
    await expect(page.locator(".approvalCode .cm-scroller")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(editor).toBeFocused();
    await expect(page.locator(".approvalCode")).toHaveCSS(
      "box-shadow",
      new RegExp(ring.replace(/[()]/g, "\\$&")),
    );
    await expect(page.locator(".approvalCode .cm-cursor").first()).toHaveCSS(
      "border-left-color",
      ring,
    );
  });
}

for (const language of ["en", "he"])
  for (const appearance of ["light", "dark"]) {
    test(`composer autofocus stays quiet until explicit Tab navigation in ${language} ${appearance}`, async ({
      page,
    }) => {
      await showCandidate(page, snapshot("stopped", null), {
        language,
        appearance,
      });
      const writer = page.locator(".writingDesk");
      const input = writer.locator("textarea:not([aria-hidden])");
      await expect(input).toBeFocused();
      await expect(writer).not.toHaveCSS("outline-style", "solid");
      await input.press("a");
      await expect(input).toHaveValue("a");
      await expect(writer).not.toHaveCSS("outline-style", "solid");
      await page.reload();
      await expect(input).toBeFocused();
      await expect(writer).not.toHaveCSS("outline-style", "solid");
      await input.click();
      await expect(writer).not.toHaveCSS("outline-style", "solid");
      await input.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(input).toBeFocused();
      await expect(writer).toHaveCSS("outline-style", "solid");
      await expect(writer).toHaveCSS("outline-width", "2px");
      await input.press("b");
      await expect(writer).not.toHaveCSS("outline-style", "solid");
      await input.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(input).toBeFocused();
      await expect(writer).toHaveCSS("outline-style", "solid");
      await input.click();
      await expect(writer).not.toHaveCSS("outline-style", "solid");
    });
  }

for (const language of ["en", "he"]) {
  test(`ellipsis hints stay short while accessible chat names remain specific in ${language}`, async ({
    page,
  }) => {
    const title =
      "User-authored conversation title that must remain exactly as typed";
    await showCandidate(
      page,
      { ...snapshot("stopped", null), title },
      { language, appearance: language === "he" ? "dark" : "light" },
    );
    const trigger = page.locator(".historyItem.current .conversationMenu");
    await expect(trigger).toHaveAccessibleName(
      (language === "he" ? "אפשרויות צ'אט · " : "Chat options · ") + title,
    );
    for (const more of [trigger, page.locator(".pinnedChatTitle .conversationMenu")]) {
      await more.scrollIntoViewIfNeeded();
      const originalBounds = (await more.boundingBox())!;
      await more.hover();
      const tooltip = page.getByRole("tooltip");
      await expect(tooltip).toHaveText(language === "he" ? "עוד" : "More");
      await expect(tooltip).not.toContainText(title);
      await expect(more).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(more.locator("svg")).toHaveCSS("stroke-width", "2.55px");
      await expect(more.locator("svg")).toHaveCSS(
        "color",
        language === "he" ? "rgb(252, 248, 253)" : "rgb(47, 37, 45)",
      );
      expect(await more.boundingBox()).toEqual(originalBounds);
      await expect.poll(async () => {
        const bounds = await tooltip.boundingBox();
        return bounds ? bounds.y + bounds.height : Infinity;
      }).toBeLessThan(originalBounds.y);
      await more.click();
      await expect(page.getByRole("menu")).toBeVisible();
      await expect(more).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(more.locator("svg")).toHaveCSS("stroke-width", "2.55px");
      await expect(tooltip).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(more).toBeFocused();
      await expect(more).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    }
    await expect(page.locator(".pinnedChatTitle")).toContainText(title);
  });
}
