// TD-85 smoke test for the synthetic demo (first draft by Gemini, integrated by Claude).
// Run: npx playwright install chromium (once), then npm run e2e
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {defineConfig, devices} from '@playwright/test';

// The PC keeps browser binaries inside the workspace. Other checkouts use Playwright defaults.
const cache=resolve('../out/pw-browsers');
if(existsSync(cache))process.env.PLAYWRIGHT_BROWSERS_PATH??=cache;

export default defineConfig({
  outputDir:resolve('../out','e2e-'+Date.now()),
  testDir: './e2e',
  retries: 0,
  use: {baseURL: 'http://localhost:5199', trace: 'off'},
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
  webServer: [{
    // Both servers consume the same committed fixtures. Avoid rewriting them while building.
    command: 'npx vite --config web/vite.config.ts --mode demo --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: true,
  },{
    command: 'npm run build:demo && npx vite preview --outDir dist-demo --base /turning-point/ --host 127.0.0.1 --port 5200 --strictPort',
    url: 'http://127.0.0.1:5200/turning-point/',
    reuseExistingServer: false,
  }],
});
