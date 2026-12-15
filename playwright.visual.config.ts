import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e/visual",
  snapshotPathTemplate: "{testDir}/__baseline__/{arg}{ext}",
  timeout: 600_000,
  fullyParallel: true,
  retries: 1,
  workers: 8,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3311" },
  webServer: { command: "npm run start -- -p 3311", url: "http://localhost:3311", reuseExistingServer: true, timeout: 60_000 },
});
