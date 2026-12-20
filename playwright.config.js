import { defineConfig, devices } from '@playwright/test';

// Testele rulează pe versiunea construită (npm run build + vite preview), ca în producție.
// Local, setează PW_CHANNEL=chrome ca să folosești Chrome-ul instalat în loc de browserele Playwright.
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'ro-RO',
    timezoneId: 'Europe/Bucharest',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], ...(channel ? { channel } : {}) } },
    { name: 'mobil-android', use: { ...devices['Pixel 7'], ...(channel ? { channel } : {}) } },
    ...(channel ? [] : [{ name: 'mobil-iphone', use: { ...devices['iPhone 14'] } }]),
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
