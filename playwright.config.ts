import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 3001)
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`

// E2E tests drive the real frontend against the real API (VITE_API_URL in
// .env.localdeploy.private). Start the API before running tests that need data.
export default defineConfig({
    testDir: './tests/e2e',
    outputDir: './test-results',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: [
        ['list'],
        ['html', { outputFolder: 'playwright-report', open: 'never' }],
        ['json', { outputFile: 'test-results/results.json' }],
    ],
    use: {
        baseURL,
        locale: 'th-TH',
        timezoneId: 'Asia/Bangkok',
        screenshot: 'on',
        // E2E_VIDEO=1 records every test (e.g. to show a run); otherwise only failures.
        video: {
            mode: process.env.E2E_VIDEO ? 'on' : 'retain-on-failure',
            size: { width: 1280, height: 720 },
        },
        launchOptions: { slowMo: Number(process.env.E2E_SLOW_MO ?? 0) },
        trace: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
    webServer: process.env.E2E_BASE_URL
        ? undefined
        : {
              command: `npm run dev -- --port ${port} --strictPort`,
              url: baseURL,
              reuseExistingServer: !process.env.CI,
              timeout: 120_000,
          },
})
