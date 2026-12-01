import { repositoryPath } from "./paths";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  outputDir: repositoryPath(
    process.env.TACT_E2E_OUTPUT_DIR ?? ".artifacts/e2e",
  ),
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 12_000 },
  reporter: [["list"]],
  use: {
    baseURL: process.env.TACT_WEB_URL ?? "http://localhost:6173",
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "light",
    screenshot: "only-on-failure",
    launchOptions: {
      executablePath:
        process.env.TACT_CHROMIUM ?? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
  },
});
