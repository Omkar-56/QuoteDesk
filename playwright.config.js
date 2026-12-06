import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const port = process.env.E2E_PORT || "4273";
const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: { baseURL, channel: process.env.BROWSER_CHANNEL || undefined },
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: "node server/index.js",
    url: baseURL,
    env: {
      PORT: port,
      HOST: "127.0.0.1",
      DATABASE_URL: "",
      DATA_DIR: mkdtempSync(join(tmpdir(), "quotedesk-e2e-")),
    },
    reuseExistingServer: false,
  },
});
