// Deterministic screenshots of the 3D scene for visual review.
// Usage: node scripts/shots.mjs <outDir> [baseUrl]
// Renders on the real GPU (headless Chrome + ANGLE Metal on macOS), waits for `data-shot-ready`.
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const outDir = process.argv[2] ?? 'shots';
const base = (process.argv[3] ?? 'http://localhost:3000/portfolio/').replace(/\/?$/, '/');
const params = 'quality=high&shot=1';

const shots = [
  { name: 'desktop-overview', path: '', viewport: { width: 1440, height: 900 } },
  { name: 'desktop-veni', path: 'hives/veni/', viewport: { width: 1440, height: 900 } },
  { name: 'desktop-khnure', path: 'hives/khnure/', viewport: { width: 1440, height: 900 } },
  { name: 'mobile-overview', path: '', viewport: { width: 390, height: 844 }, mobile: true },
  { name: 'mobile-archysoft', path: 'hives/archysoft/', viewport: { width: 390, height: 844 }, mobile: true },
];

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const s of shots) {
  const context = await browser.newContext({
    viewport: s.viewport,
    deviceScaleFactor: 2,
    isMobile: !!s.mobile,
    hasTouch: !!s.mobile,
  });
  await context.addInitScript(() => sessionStorage.setItem('apiary:intro-seen', '1'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${base}${s.path}?${params}`);
  await page.locator('[data-shot-ready]').waitFor({ state: 'attached', timeout: 60_000 });
  await page.waitForTimeout(400);
  const file = `${outDir}/${s.name}.png`;
  await page.screenshot({ path: file });
  console.log(`${file}${errors.length ? `  ERRORS: ${errors.join(' | ')}` : ''}`);
  await context.close();
}
await browser.close();
