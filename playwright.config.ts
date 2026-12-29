import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/browser.spec.ts",
  workers: 1,
  timeout: 60000,
  use: { baseURL: "http://127.0.0.1:" + (process.env.MOR_TEST_PORT ?? 43879) },
  projects: [
    { name: "chrome", use: { channel: "chrome" } },
    { name: "edge", use: { channel: "msedge" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
});
