import { defineConfig, devices } from "@playwright/test";
import { PACKS_PASSWORD } from "./e2e/packs-password";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    {
      name: "chromium",
      // After the device preset, which sets its own viewport.
      use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 667 } },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    // A reused server would keep its own store variables instead of the blanked ones below.
    reuseExistingServer: false,
    timeout: 120_000,
    // Empty strings force the in-memory store, and PACKS_PASSWORD is the test value, whatever the shell or a .env file sets.
    env: {
      KV_REST_API_URL: "",
      KV_REST_API_TOKEN: "",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      PACKS_PASSWORD,
    },
  },
});
