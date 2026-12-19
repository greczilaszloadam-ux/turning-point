// TD-85 smoke test for the synthetic demo (first draft by Gemini, integrated by Claude).
// Run: npx playwright install chromium (once), then npm run e2e
import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  retries: 0,
  use: {baseURL: 'http://localhost:5199', trace: 'off'},
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
  webServer: {
    command: 'npm run demo:data && npx vite --config web/vite.config.ts --mode demo --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: true,
  },
});
