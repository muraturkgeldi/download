import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  timeout: 90_000,
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'android',  use: { ...devices['Pixel 5'] } },
  ],
});
