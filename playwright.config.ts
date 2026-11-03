import { defineConfig, devices } from "@playwright/test";
const testDatabase = process.env.TEST_DATABASE_URL;
if (!testDatabase)
  throw new Error(
    "Set TEST_DATABASE_URL to a dedicated migrated PostgreSQL test database before running browser tests.",
  );
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 40_000,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:5177",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    viewport: { width: 2000, height: 1000 },
  },
  webServer: [
    {
      command: "npm run start -w @kanban/api",
      url: "http://127.0.0.1:5057/api/health",
      timeout: 30_000,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: testDatabase,
        PORT: "5057",
        CLIENT_URL: "http://127.0.0.1:5177",
        JWT_SECRET: "browser-test-signing-secret-at-least-32-characters",
        GEMINI_API_KEY: "",
        GEMINI_MODEL: "",
      },
    },
    {
      command:
        "npm run dev -w @kanban/web -- --host 127.0.0.1 --port 5177 --strictPort",
      url: "http://127.0.0.1:5177",
      timeout: 30_000,
      reuseExistingServer: false,
      env: {
        VITE_API_URL: "http://127.0.0.1:5057/api",
        VITE_SOCKET_URL: "http://127.0.0.1:5057",
      },
    },
  ],
});
