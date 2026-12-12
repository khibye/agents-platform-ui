import { expect, test } from "../../../../coverage/fixture";
import {
  adoptHistoryControls,
  adoptWelcomeUpdates,
  alignDesktopShell,
  adoptChatWording,
} from "./approved-shell";
import { compareToPreview } from "./compare";
import {
  appearances,
  prepareCandidate,
  prepareReference,
  screenshotOptions,
  showScene,
} from "../reference/states";

for (const size of ["desktop", "mobile"] as const) {
  for (const mode of appearances) {
    for (const scene of ["workspace", "draft"] as const) {
      test(`${size} ${mode.language} ${mode.dark ? "dark" : "light"} ${scene} matches approved preview`, async ({
        page,
        browser,
      }, info) => {
        const reference = await prepareReference(browser, mode, size);
        try {
          await alignDesktopShell(reference.page);
          await prepareCandidate(page, mode, size);
          await Promise.all([
            showScene(reference.page, mode, scene),
            showScene(page, mode, scene),
          ]);
          await adoptHistoryControls(reference.page, page);
          await adoptChatWording(reference.page);
          if (scene === "workspace") await adoptWelcomeUpdates(reference.page);
          // The low-contrast strokes are an intentional accessibility correction.
          // Compare their new paint while still checking every pixel of their shapes and layout.
          if (size === "desktop" && mode.dark && scene === "draft") {
            const selector = ".historyHeading button svg";
            const actualIcons = page.locator(selector);
            await expect(actualIcons).toHaveCount(3);
            for (const icon of await actualIcons.all()) {
              await expect(icon).toHaveCSS("stroke", "rgb(192, 169, 186)");
            }
            // Adding the reference action can trigger a flex-layout settle.
            // Keep the exact geometry assertion, observing both final layouts.
            await expect
              .poll(async () => {
                const bounds = await Promise.all(
                  [reference.page, page].map((p) =>
                    p.locator(selector).evaluateAll((icons) =>
                      icons.map((icon) => {
                        const { x, y, width, height } =
                          icon.getBoundingClientRect();
                        return [x, y, width, height];
                      }),
                    ),
                  ),
                );
                return JSON.stringify(bounds[1]) === JSON.stringify(bounds[0]);
              })
              .toBe(true);
            await reference.page.addStyleTag({
              content:
                'html[data-theme="dark"] .historyHeading button svg { stroke: #c0a9ba; }',
            });
          }
          // History sections were explicitly redesigned. Keep the approved
          // welcome and conversation canvas comparisons; section geometry and
          // containment are covered by the dedicated resize/drag journeys.
          const surface = scene === "draft" ? ".work" : ".shell";
          const [expected, actual] = await Promise.all([
            reference.page.locator(surface).screenshot(screenshotOptions),
            page.locator(surface).screenshot(screenshotOptions),
          ]);
          await compareToPreview(expected, actual, info);
        } finally {
          await reference.context.close();
        }
      });
    }
  }
}
