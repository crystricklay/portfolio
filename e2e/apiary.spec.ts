import { expect, test, type Page } from '@playwright/test';

/** `?quality=medium` pins the 3D tier: SwiftShader would otherwise (correctly) be classified as low. */
const HOME_3D = './?quality=medium';

/** Waits until the 3D scene has compiled its shaders; before that, software WebGL can block the main thread. */
async function waitForScene(page: Page) {
  await expect(page.locator('[data-scene-ready]')).toHaveCount(1, { timeout: 30_000 });
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test.describe('with animations', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('intro introduces the owner and opens the apiary', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(HOME_3D);
    await waitForScene(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Vladyslav Nenchyn' })).toBeVisible();
    await expect(page.getByTestId('apiary-canvas').locator('canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Enter the apiary' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Vladyslav Nenchyn' })).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Hives' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test('a hive opens from the keyboard, updates the URL and closes with Escape', async ({ page }) => {
  await page.goto(HOME_3D);
  await waitForScene(page);
  await page.getByRole('button', { name: 'Enter the apiary' }).click();

  const dock = page.getByRole('navigation', { name: 'Hives' });
  await dock.getByRole('link', { name: /Archysoft/ }).focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/portfolio\/hives\/archysoft\/$/);
  const panel = page.getByTestId('hive-panel');
  await expect(panel.getByRole('heading', { level: 1, name: 'Archysoft' })).toBeVisible();
  await expect(panel.getByText('AI-powered lead search across about 40 million data points')).toBeVisible();

  await panel.getByRole('link', { name: /Freelance \(Upwork\)/ }).click();
  await expect(page).toHaveURL(/\/hives\/upwork\/$/);
  await expect(panel.getByRole('heading', { level: 1, name: 'Freelance (Upwork)' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/portfolio\/$/);
  await expect(page.getByTestId('hive-panel')).toHaveCount(0);
  // The canvas survives client-side navigation (it lives in the shared layout).
  await expect(page.getByTestId('apiary-canvas').locator('canvas')).toHaveCount(1);
});

test('hive pages are pre-rendered with their content', async ({ request }) => {
  const res = await request.get('hives/veni/');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toContain('Veni');
  expect(html).toContain('IT Consultant');
  expect(html).toContain('Copilot Studio');
});

test('multi-tier hives switch roles', async ({ page }) => {
  await page.goto('hives/khnure/?quality=medium');
  await waitForScene(page);
  const panel = page.getByTestId('hive-panel');
  await expect(panel.getByText(/Scrum Master for|Planned and facilitated/)).toBeVisible();
  await panel.getByRole('button', { name: 'B.Sc. Software Engineering' }).click();
  await expect(panel.getByRole('button', { name: 'B.Sc. Software Engineering' })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByText('Completed the four-year Software Engineering programme')).toBeVisible();
});

test('list view contains every hive, skills and contact', async ({ page }) => {
  await page.goto('list/');
  for (const name of ['Veni', 'Vanylven kommune', 'Freelance (Upwork)', 'Archysoft', 'Igor Sikorsky Kyiv Polytechnic Institute', 'OneReach.ai', 'Kharkiv National University of Radio Electronics']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'vladyslav.nenchyn@gmail.com' })).toBeVisible();
  await expect(page.getByText('Copilot Studio').first()).toBeVisible();
  await expect(page.getByTestId('apiary-canvas')).toHaveCount(0);
});

test('without WebGL2 the home page falls back to the list', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === 'webgl2' || type === 'webgl') return null;
      return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto('./');
  await expect(page.getByRole('note')).toContainText('list view');
  await expect(page.getByRole('heading', { level: 2, name: 'Archysoft' })).toBeVisible();
  await expect(page.getByTestId('apiary-canvas')).toHaveCount(0);
});

test('contact dialog opens and closes', async ({ page }) => {
  await page.goto('list/');
  await page.getByRole('button', { name: 'Contact' }).click();
  const dialog = page.getByRole('dialog', { name: 'Get in touch' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', 'https://www.linkedin.com/in/vladyslav-nenchyn/');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('sitemap lists every route under the base path', async ({ request }) => {
  const xml = await (await request.get('sitemap.xml')).text();
  expect(xml).toContain('/portfolio/hives/veni/');
  expect(xml).toContain('/portfolio/list/');
});

test('unknown hives return the 404 page', async ({ request }) => {
  const res = await request.get('hives/does-not-exist/');
  expect(res.status()).toBe(404);
  expect(await res.text()).toContain('This cell is empty');
});

test('Escape in the contact dialog keeps the open hive', async ({ page }) => {
  await page.goto('hives/veni/?quality=medium');
  await waitForScene(page);
  await expect(page.getByTestId('hive-panel')).toBeVisible();
  await page.getByRole('button', { name: 'Contact' }).click();
  await expect(page.getByRole('dialog', { name: 'Get in touch' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Get in touch' })).toBeHidden();
  await expect(page).toHaveURL(/\/hives\/veni\/(\?.*)?$/);
  await expect(page.getByTestId('hive-panel')).toBeVisible();
});

test('closing a hive returns focus to its dock chip', async ({ page }) => {
  await page.goto(HOME_3D);
  await waitForScene(page);
  await page.getByRole('button', { name: 'Enter the apiary' }).click();
  await page.getByRole('navigation', { name: 'Hives' }).getByRole('link', { name: /OneReach/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'OneReach.ai' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/portfolio\/$/);
  await expect(page.getByRole('navigation', { name: 'Hives' }).getByRole('link', { name: /OneReach/ })).toBeFocused();
});

test('arrow keys scroll the list view instead of orbiting the camera', async ({ page }) => {
  await page.goto('list/?quality=medium');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('returning visitors skip the intro without a flash', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('apiary:intro-seen', '1'));
  await page.goto(HOME_3D);
  await expect(page.locator('[data-intro]')).toBeHidden();
});
