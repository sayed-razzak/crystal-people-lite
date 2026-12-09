import { defineConfig } from "@playwright/test";

const app = "http://localhost:3123";
const fixture = "http://localhost:3124";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: app, browserName: "chromium", trace: "retain-on-failure",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
      ignoreDefaultArgs: ["--disable-back-forward-cache"],
    },
  },
  webServer: [
    { command: "node --import tsx tests/support/supabase-fixture.ts", url: fixture + "/health", timeout: 30000 },
    { command: "npm run build && npm run start -- --hostname localhost --port 3123", url: app, timeout: 120000, env: {
      CRYSTAL_PLAYWRIGHT_BUILD: "1",
      NEXT_PUBLIC_APP_URL: app, NEXT_PUBLIC_SUPABASE_URL: fixture, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
      DEMO_MANAGER_PASSWORD: "test-manager-password", DEMO_EMPLOYEE_PASSWORD: "test-employee-password",
      SUPABASE_SECRET_KEY: "", SUPABASE_SERVICE_ROLE_KEY: "",
      GOOGLE_SHEETS_MANAGER_ID: "", GOOGLE_SHEETS_CLIENT_EMAIL: "", GOOGLE_SHEETS_PRIVATE_KEY: "", GOOGLE_SHEETS_SPREADSHEET_ID: "",
      GROQ_API_KEY: "", GOOGLE_GENERATIVE_AI_API_KEY: "",
      AI_ENABLED: "false", DEMO_REVIEW_MONTH: "",
    } },
  ],
});
