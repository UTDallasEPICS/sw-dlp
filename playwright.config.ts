import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.test' })


export default defineConfig({
 testDir: './tests/e2e',
 fullyParallel: false,
 workers: 1,
 retries: 0,
 timeout: 90_000,
 expect: {
   timeout: 10_000,
 },
 reporter: [
   ['list'],
   ['html', { outputFolder: 'tmp/playwright-report', open: 'never' }],
 ],
 outputDir: 'tmp/playwright-results',
 use: {
   baseURL: 'http://localhost:3000',
   trace: 'on-first-retry',
   screenshot: 'only-on-failure',
 },
 projects: [
   { name: 'setup', testMatch: /auth\.setup\.ts/ },
   {
     name: 'desktop',
     use: { ...devices['Desktop Chrome'] },
     dependencies: ['setup'],
     testIgnore: /auth\.setup\.ts/,
   },
   {
     name: 'mobile',
     use: { ...devices['iPhone 13'] },
     dependencies: ['setup'],
     testIgnore: /auth\.setup\.ts/,
   },
 ],
 webServer: {
   command:
     'pnpm dev',
   url: 'http://localhost:3000',
   reuseExistingServer: true,
   timeout: 120_000
 },
})
