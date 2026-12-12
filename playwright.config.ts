import { defineConfig, devices } from "@playwright/test";
const external = process.env.COMPOSE_TEST_URL;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: "list",
  use: { baseURL: external || "http://127.0.0.1:4189" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
  globalSetup: external ? undefined : "./e2e/server.ts",
});
