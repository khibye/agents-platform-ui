import { repositoryPath } from "../../../paths";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "../../../../coverage/fixture";
import { verifyApprovedPreview } from "./reference-integrity";
import {
  appearances,
  prepareReference,
  screenshotOptions,
  showScene,
} from "./states";

test("capture approved preview baselines", async ({ browser }) => {
  await verifyApprovedPreview();
  const folder = repositoryPath(".artifacts", "approved-preview");
  await mkdir(folder, { recursive: true });
  for (const size of ["desktop", "mobile"] as const) {
    for (const mode of appearances) {
      const { context, page } = await prepareReference(browser, mode, size);
      try {
        for (const scene of ["workspace", "draft"] as const) {
          await showScene(page, mode, scene);
          const filename = `${scene}-${size}-${mode.language}-${mode.dark ? "dark" : "light"}.png`;
          await writeFile(
            path.join(folder, filename),
            await page.screenshot(screenshotOptions),
          );
        }
      } finally {
        await context.close();
      }
    }
  }
});
