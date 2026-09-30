import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

const apiPort = Number(process.env.WHITEBOARD_API_PORT || 24123);
const clientPort = Number(process.env.WHITEBOARD_CLIENT_PORT || 25173);
const baseURL = `http://127.0.0.1:${clientPort}`;
const apiURL = `http://127.0.0.1:${apiPort}`;
export default defineConfig({
  testDir: './tests', timeout: 30_000, expect: { timeout: 8_000 },
  fullyParallel: false, workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [
    {
      command: 'npm run dev:server', url: `${apiURL}/health`, reuseExistingServer: false, timeout: 30_000,
      env: { HOST: '127.0.0.1', PORT: String(apiPort), DATA_DIR: process.env.WHITEBOARD_E2E_DATA_DIR || resolve('.test-data'), ALLOWED_ORIGINS: baseURL },
    },
    {
      command: `npm run dev --prefix client -- --port ${clientPort} --strictPort`, url: baseURL, reuseExistingServer: false, timeout: 45_000,
      env: { VITE_SYNC_URL: apiURL.replace('http', 'ws') },
    },
  ],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
