import { expect, test } from "../../../../coverage/fixture";
import { showCandidate, snapshot } from "../../support/control-snapshot";

for (const language of ["en", "he"]) {
  test(
    "new conversation starts with a quiet title and returns focus in " +
      language,
    async ({ page }) => {
      const he = language === "he";
      await showCandidate(page, snapshot("stopped", null), {
        language,
        appearance: he ? "dark" : "light",
      });
      const opener = page.getByRole("button", {
        name: he ? "צ'אט חדש" : "New chat",
        exact: true,
      });
      const dialog = page.getByRole("dialog");
      const title = dialog.getByRole("heading");
      const close = dialog.getByRole("button", {
        name: he ? "סגירה" : "Close",
        exact: true,
      });
      await opener.click();
      await expect(title).toBeFocused({ timeout: 1500 });
      expect(
        await title.evaluate((el) => getComputedStyle(el).outlineStyle),
      ).toBe("none");
      await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      expect(
        await close.evaluate((el) => getComputedStyle(el).outlineStyle),
      ).not.toBe("none");
      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
      await opener.press("Enter");
      await expect(title).toBeFocused();
      await dialog
        .getByRole("button", { name: he ? /^צ׳ייסר יחיד/ : /^Single Chaser/ })
        .click();
      await expect(title).toHaveText(he ? "ספריית צ׳ייסרים" : "Chaser directory");
      await expect(title).toBeFocused();
      await dialog.getByRole("button", { name: he ? "חזרה" : "Back", exact: true }).click();
      await expect(title).toHaveText(he ? "צ'אט חדש" : "New chat");
      const single = dialog.getByRole("button", { name: he ? /^צ׳ייסר יחיד/ : /^Single Chaser/ });
      await expect(single).toBeFocused();
      await single.press("Enter");
      await expect(title).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
      await opener.click();
      await dialog
        .getByRole("button", { name: he ? /^צ׳ייסר יחיד/ : /^Single Chaser/ })
        .click();
      await dialog
        .getByRole("button", { name: he ? /^חנות הספרים/ : /^Bookstore/ })
        .click();
      await expect(page.locator(".writingDesk textarea")).toBeFocused();
    },
  );
}
