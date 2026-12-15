import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "visual/**",
  timeout: 180_000,
  fullyParallel: true,
  workers: 2,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3105", channel: "chrome" },
  webServer: { command: "npm run start -- -p 3105", url: "http://localhost:3105", reuseExistingServer: true, timeout: 60_000 },
});
