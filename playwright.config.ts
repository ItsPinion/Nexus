import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:4173";
const brave = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  outputDir: "test-results",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /global\.setup\.ts/,
    },
    {
      name: "chromium",
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        ...(brave ? { launchOptions: { executablePath: brave } } : {}),
      },
    },
    {
      name: "firefox",
      dependencies: ["setup"],
      use: { ...devices["Desktop Firefox"] },
    },
  ],
  webServer: process.env.E2E_EXTERNAL_SERVERS
    ? undefined
    : [
        {
          command: "corepack pnpm --filter @nexus/api dev",
          cwd: ".",
          url: "http://127.0.0.1:3000/health",
          reuseExistingServer: !process.env.CI,
          env: {
            DATABASE_URL:
              process.env.DATABASE_URL ??
              "postgresql://nexus:nexus_dev_password@127.0.0.1:5432/nexus",
            API_PORT: process.env.API_PORT ?? "3000",
            WEB_ORIGIN: process.env.WEB_ORIGIN ?? baseURL,
            ...(process.env.CLERK_SECRET_KEY
              ? { CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY }
              : {}),
            ...(process.env.CLERK_PUBLISHABLE_KEY
              ? { CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY }
              : {}),
            NODE_ENV: "test",
          },
          timeout: 30_000,
        },
        {
          command:
            "corepack pnpm --filter @nexus/web exec vite --host 127.0.0.1 --port 4173",
          cwd: ".",
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          env: {
            VITE_API_URL: process.env.VITE_API_URL ?? "http://127.0.0.1:3000",
            ...(process.env.VITE_CLERK_PUBLISHABLE_KEY
              ? {
                  VITE_CLERK_PUBLISHABLE_KEY:
                    process.env.VITE_CLERK_PUBLISHABLE_KEY,
                }
              : {}),
          },
          timeout: 30_000,
        },
      ],
});
