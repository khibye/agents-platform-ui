import { mkdirSync } from "node:fs";
import { repositoryPath } from "../../../../paths";
import {
  installAuditEngine,
  checkAccessibility,
} from "../../../accessibility/audit/check";
import { expect, test } from "../../../../../coverage/fixture";
import {
  review,
  showCandidate,
  snapshot,
} from "../../../support/control-snapshot";

test.use({ bypassCSP: true });

test("many native arguments stay discoverable and Save remains outside the scrolling editor", async ({
  page,
}) => {
  const args = Object.fromEntries(
    Array.from({ length: 24 }, (_, i) => [
      "field_" + (i + 1),
      "Value " + (i + 1),
    ]),
  );
  await page.setViewportSize({ width: 390, height: 720 });
  await showCandidate(
    page,
    snapshot(
      "approval",
      review([
        {
          name: "update_record",
          description: "Review record changes.",
          args,
        },
      ]),
    ),
  );
  await page.route("**/v1/preferences", (route) =>
    route.fulfill({
      json: { language: "he", appearance: "dark", revision: 0 },
    }),
  );
  await page.reload();
  await expect(
    page.locator(".approvalFacts .approvalFact:visible"),
  ).toHaveCount(6);
  await page.locator(".proposal details").first().locator("summary").click();
  await expect(page.locator(".proposal")).toContainText("Value 24");
  await page.getByRole("button", { name: "עריכה", exact: true }).click();
  const fields = page.locator(".approvalFields");
  await expect(fields.locator("input")).toHaveCount(24);
  expect(
    await fields.evaluate((node) => node.scrollHeight > node.clientHeight),
  ).toBe(true);
  const save = page.getByRole("button", { name: "שמירה", exact: true });
  await expect(save).toBeInViewport();
  await fields.locator("input").last().fill("Revised final field");
  await expect(save).toBeInViewport();
  mkdirSync(repositoryPath(".artifacts/approval-redesign"), {
    recursive: true,
  });
  await page.locator(".proposal").screenshot({
    path: repositoryPath(".artifacts/approval-redesign/he-dark-many-edit.png"),
  });
});

for (const mode of [
  { language: "en", appearance: "light", width: 1280 },
  { language: "he", appearance: "dark", width: 390 },
]) {
  test(`large nested JSON keeps controls reachable in ${mode.language} ${mode.appearance}`, async ({
    page,
  }, info) => {
    const nested = {
      preferences: {
        notifications: {
          filters: {
            items: Array.from({ length: 80 }, (_, index) => ({
              index,
              description: "A long source value ".repeat(35),
            })),
          },
        },
      },
    };
    await page.setViewportSize({ width: mode.width, height: 720 });
    await showCandidate(
      page,
      snapshot(
        "approval",
        review([
          {
            name: "update_profile",
            description: "Review profile changes.",
            args: { profile: nested },
          },
        ]),
      ),
    );
    await page.route("**/v1/preferences", (route) =>
      route.fulfill({
        json: {
          language: mode.language,
          appearance: mode.appearance,
          revision: 0,
        },
      }),
    );
    await page.reload();
    await page
      .getByRole("button", {
        name: mode.language === "en" ? "Edit" : "עריכה",
        exact: true,
      })
      .click();
    const save = page.getByRole("button", {
      name: mode.language === "en" ? "Save" : "שמירה",
      exact: true,
    });
    const input = page.locator(".proposal .cm-content[contenteditable=true]");
    await expect(input).toBeVisible();
    await expect(page.locator(".cm-gutters")).toBeVisible();
    expect(
      await page
        .locator(".proposal .cm-scroller")
        .evaluate((node) => node.scrollHeight > node.clientHeight),
    ).toBe(true);
    await input.fill("{");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(save).toBeInViewport();
    await input.fill(JSON.stringify(nested));
    await expect(input).toHaveAttribute("aria-invalid", "false");
    await page
      .getByRole("button", {
        name: mode.language === "en" ? "Format" : "עיצוב",
        exact: true,
      })
      .click();
    await page.locator(".proposal .request strong").click();
    await page.locator(".cm-scroller").evaluate((node) => {
      node.scrollTop = 0;
      node.scrollLeft = 0;
    });
    await expect(page.locator(".cm-lineNumbers")).toBeVisible();
    await expect(page.locator(".cm-foldGutter")).toBeVisible();
    await expect(save).toBeInViewport();
    await installAuditEngine(page);
    await checkAccessibility(page, "nested-json-editor", info);
    mkdirSync(repositoryPath(".artifacts/approval-redesign"), {
      recursive: true,
    });
    await page.locator(".proposal").screenshot({
      path: repositoryPath(
        mode.language === "en"
          ? ".artifacts/approval-redesign/nested-json-edit.png"
          : ".artifacts/approval-redesign/he-dark-nested-json-edit.png",
      ),
    });
  });
}
