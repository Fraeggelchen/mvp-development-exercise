import { defineConfig, devices } from "@playwright/test";
const port = Number(process.env.TEST_PORT || 8787);
const variant = process.env.TEST_VARIANT || "core";
if (!["core", "learning"].includes(variant))
  throw new Error("TEST_VARIANT must be core or learning");
export default defineConfig({
  testDir: "./test/browser",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    {
      name: "desktop",
      use: { browserName: "chromium", viewport: { width: 1440, height: 1000 } },
    },
    { name: "mobile-safari", use: { ...devices["iPhone 13"] } },
  ],
  webServer: {
    command: `npm run dev:applet:${variant} -- --port ${port}`,
    url: `http://127.0.0.1:${port}/health`,
    // Always start the requested variant, not a possibly different running build.
    reuseExistingServer: false,
    timeout: 120000,
  },
});
