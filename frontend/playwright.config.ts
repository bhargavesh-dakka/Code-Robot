import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

// Local servers must never go through an HTTP proxy (sandboxes often set one, which breaks
// Playwright's webServer health checks). Child processes and workers inherit this environment.
for (const name of ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy"]) {
  delete process.env[name];
}
process.env.NO_PROXY = "127.0.0.1,localhost,::1";
process.env.no_proxy = process.env.NO_PROXY;
delete process.env.NODE_USE_ENV_PROXY;
// Node (>=24) reads the proxy environment at startup; re-read it now that it is cleared.
const nodeHttp = http as typeof http & { setGlobalProxyFromEnv?: () => void };
nodeHttp.setGlobalProxyFromEnv?.();

const frontendDir = __dirname;
const backendDir = path.resolve(frontendDir, "..", "backend");
const tmpDir = path.join(frontendDir, "e2e", ".tmp");
const python = path.join(
  backendDir,
  ".venv",
  process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
);

// One throwaway database per run. Workers inherit the same run id through the environment,
// so only files from earlier runs are removed.
const runId = (process.env.ARCADE_E2E_RUN ??= String(Date.now()));
fs.mkdirSync(tmpDir, { recursive: true });
for (const file of fs.readdirSync(tmpDir)) {
  if (file.startsWith("arcade-") && !file.startsWith(`arcade-${runId}.`)) {
    fs.rmSync(path.join(tmpDir, file), { force: true });
  }
}
const databaseUrl = `sqlite:///${path.join(tmpDir, `arcade-${runId}.db`).replaceAll("\\", "/")}`;

const FRONTEND_PORT = Number(process.env.E2E_FRONTEND_PORT ?? 3100);
const BACKEND_PORT = Number(process.env.E2E_BACKEND_PORT ?? 8000);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://127.0.0.1:${FRONTEND_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      name: "backend",
      command: `"${python}" -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port ${BACKEND_PORT}`,
      cwd: backendDir,
      port: BACKEND_PORT,
      env: { ARCADE_DATABASE_URL: databaseUrl },
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: "pipe",
      stderr: "pipe",
    },
    {
      name: "frontend",
      command: `npm run build && npm run start -- --hostname 127.0.0.1 --port ${FRONTEND_PORT}`,
      cwd: frontendDir,
      port: FRONTEND_PORT,
      env: { API_ORIGIN: `http://127.0.0.1:${BACKEND_PORT}` },
      reuseExistingServer: false,
      timeout: 240_000,
      stdout: "pipe",
      stderr: "pipe",
    },
  ],
});
