import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 45000,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:4175/demo/",
    viewport: { width: 1440, height: 900 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: { command: "node scripts/serve.mjs", url: "http://127.0.0.1:4175/demo/" },
});
