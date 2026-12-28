import { defineConfig, devices } from '@playwright/test';

// A port of its own, so tests never run against a dev server using the real API
const PORT = 8090;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // Nothing listens on port 9, so a request that is not mocked cannot reach a real backend
    env: { VITE_API_URL: '', VITE_RAZORPAY_KEY_ID: 'rzp_test_dummy', API_PROXY_TARGET: 'http://localhost:9' },
  },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    timezoneId: 'Asia/Kolkata',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'unit', testDir: 'tests/unit' },
    { name: 'integration', testDir: 'tests/integration' },
  ],
});
