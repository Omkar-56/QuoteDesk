import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
const port = process.env.E2E_PORT || "4273";
const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:" + port;
if (!process.env.E2E_BASE_URL) {
  for (const i of [1, 2]) {
    process.env["AGENT" + i + "_USERNAME"] = "fixture_agent_" + i;
    process.env["AGENT" + i + "_PASSWORD"] ||= randomUUID();
  }
}
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL,
    actionTimeout: 10000,
    channel: process.env.BROWSER_CHANNEL || undefined,
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "node tests/browser-server.js",
        url: baseURL + "/ready",
        env: { PORT: port },
      },
});
