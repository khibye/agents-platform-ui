import { expect, test } from "../../../../coverage/fixture";
import { addFolderControl, reservePagesRail } from "./approved-shell";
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
          await reservePagesRail(reference.page);
          await prepareCandidate(page, mode, size);
          await Promise.all([
            showScene(reference.page, mode, scene),
            showScene(page, mode, scene),
          ]);
          await addFolderControl(reference.page, page);
          // The low-contrast strokes are an intentional accessibility correction.
          // Compare their new paint while still checking every pixel of their shapes and layout.
          if (size === "desktop" && mode.dark && scene === "draft") {
            const selector = ".historyHeading button svg";
            const actualIcons = page.locator(selector);
            await expect(actualIcons).toHaveCount(4);
            for (const icon of await actualIcons.all()) {
              await expect(icon).toHaveCSS("stroke", "rgb(169, 154, 166)");
            }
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
            expect(bounds[1]).toEqual(bounds[0]);
            await reference.page.addStyleTag({
              content:
                'html[data-theme="dark"] .historyHeading button svg { stroke: #a99aa6; }',
            });
          }
          const [expected, actual] = await Promise.all([
            reference.page.locator(".shell").screenshot(screenshotOptions),
            page.locator(".shell").screenshot(screenshotOptions),
          ]);
          await compareToPreview(expected, actual, info);
        } finally {
          await reference.context.close();
        }
      });
    }
  }
}
