const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:3000',
    locale: 'ar-SA',
    viewport: { width: 1280, height: 800 },
  },
  webServer: process.env.PLAYWRIGHT_SKIP_WEBSERVER
    ? undefined
    : [
        {
          command: 'npm run start -w @sabeel/api',
          url: 'http://localhost:4000/health',
          reuseExistingServer: true,
          timeout: 120000,
        },
        {
          command: 'npm run start -w @sabeel/web',
          url: 'http://localhost:3000',
          reuseExistingServer: true,
          timeout: 120000,
        },
      ],
});
