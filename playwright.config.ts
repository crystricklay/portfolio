import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/** E2E runs against the production static export (`npm run build` first), served under the GitHub Pages base path. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // SwiftShader and Chromium compete for CPU time on hosted CI runners.
  workers: process.env.CI ? 1 : undefined,
  timeout: process.env.CI ? 60_000 : 30_000,
  expect: { timeout: process.env.CI ? 12_000 : 5_000 },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/portfolio/`,
    trace: 'retain-on-failure',
    // Headless CI renders WebGL on the CPU (SwiftShader). With continuous rendering, parallel workers starve
    // the main thread and client navigations time out. Reduced motion is a real site mode (on-demand frames);
    // the animated path is still covered by the intro test, which opts back in.
    reducedMotion: 'reduce',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        // Software WebGL so the 3D path runs in headless CI.
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
      },
    },
  ],
  webServer: {
    command: 'node scripts/serve-out.mjs',
    url: `http://localhost:${PORT}/portfolio/`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
});
