/* eslint-disable @typescript-eslint/no-require-imports -- Playwright configuration for the existing system Chrome. */
const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests', testMatch: ['browser.spec.cjs', 'admin.spec.cjs'], workers: 1, timeout: 60000,
  reporter: [['list'], ['json', {outputFile:'test-results/browser-results.json'}]],
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3001', headless: true, launchOptions: { executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' } },
  projects: [{name:'desktop',use:{viewport:{width:1440,height:1000}}},{name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
});
