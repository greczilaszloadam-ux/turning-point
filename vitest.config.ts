import {defineConfig} from 'vitest/config';
// Playwright specs in e2e/ run with `npm run e2e`, not with vitest.
export default defineConfig({test: {exclude: ['e2e/**', 'node_modules/**', 'dist/**']}});
