import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  // E2E cases use isolated Playwright contexts, so run independent journeys in parallel.
  fullyParallel: true,
  // Two workers match the standard GitHub-hosted runner without overloading Chromium.
  // Keep the entire browser suite bounded so CI always reaches artifact upload.
  globalTimeout: process.env.CI ? 8 * 60 * 1000 : 0,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: process.env.CI ? 25_000 : 30_000,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure"
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium", viewport: { width: 844, height: 390 } } },
    {
      name: "player-video",
      grep: /player movement video/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, video: "on" }
    }
  ],
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
