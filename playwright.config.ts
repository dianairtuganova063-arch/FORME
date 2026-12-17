import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.FORME_PORT ?? 5173);

/** E2E и a11y. Сервер поднимается сам из dist/ (нужна предварительная сборка: npm run build). */
export default defineConfig({
  testDir: 'e2e',
  timeout: 40_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices['Desktop Edge'],
    channel: 'msedge',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: true,
    timeout: 20_000,
  },
});
