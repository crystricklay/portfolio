import { expect, test, type Page } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three';
import { beePoint, beeRoutes } from '../components/scene/beeRoutes';
import { focusPose } from '../components/scene/focusPose';
import { PLINTH_SCALE, hiveCapHeight, hiveTop, presentedFrame } from '../components/scene/layout';
import { overviewPose, overviewStage } from '../components/scene/overviewPose';
import { flowerHead } from '../lib/apiary';
import { apiary, meadow } from '../lib/content';

/** `?quality=medium` pins the 3D tier: SwiftShader would otherwise (correctly) be classified as low. */
const HOME_3D = './?quality=medium';

/** Waits until the 3D scene has compiled its shaders; before that, software WebGL can block the main thread. */
async function waitForScene(page: Page) {
  await expect(page.locator('[data-scene-ready]')).toHaveCount(1, { timeout: process.env.CI ? 45_000 : 30_000 });
}

/**
 * Screen position of a bee in shot mode (frozen flight at t = 3.2, 20 bees on the medium tier) that is
 * clear of hives and flowers, so a click there can only hit the bee.
 */
function clearBeePosition(viewport: { width: number; height: number }) {
  const camera = new PerspectiveCamera(30, viewport.width / viewport.height, 0.1, 140);
  const pose = overviewPose(apiary, viewport, camera.fov);
  camera.position.copy(pose.position);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
  const toScreen = (v: Vector3) => {
    const p = v.clone().project(camera);
    return { x: ((p.x + 1) * viewport.width) / 2, y: ((1 - p.y) * viewport.height) / 2 };
  };
  // Every hive's outline (plinth and lid corners, and their midpoints up the body) and every flower head.
  const obstacles = [
    ...apiary.flatMap((h) => {
      const radius = h.radius * PLINTH_SCALE * 1.15;
      const top = hiveTop(h.tierHeights) + hiveCapHeight(h.hive.type);
      return Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3).flatMap((a) =>
        [0, 0.5, 1].map((k) => toScreen(new Vector3(h.position[0] + radius * Math.cos(a), k * top, h.position[2] + radius * Math.sin(a)))),
      );
    }),
    ...meadow.map((f) => toScreen(new Vector3(...flowerHead(f)))),
  ];
  const stage = overviewStage(viewport);
  const candidates = beeRoutes(apiary, meadow, 20)
    .map((route) => toScreen(beePoint(route, 3.2, new Vector3())))
    .filter((p) => p.x > 24 && p.x < viewport.width - 24 && p.y > stage.top && p.y < stage.bottom);
  const clearance = (p: { x: number; y: number }) => Math.min(...obstacles.map((o) => Math.hypot(o.x - p.x, o.y - p.y)));
  const best = candidates.sort((a, b) => clearance(b) - clearance(a))[0];
  expect(best, 'a bee is visible in the overview').toBeDefined();
  expect(clearance(best), 'the bee is clear of hives and flowers').toBeGreaterThan(30);
  return { x: Math.round(best.x), y: Math.round(best.y) };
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

  test('List fades the 3D stage while keeping the same canvas size', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('apiary:intro-seen', '1'));
    await page.goto(HOME_3D);
    await waitForScene(page);

    const canvas = page.getByTestId('apiary-canvas');
    const stage = canvas.locator('..');
    const size = () => stage.evaluate((element) => [element.clientWidth, element.clientHeight]);
    const originalSize = await size();
    const fades = await stage.evaluateHandle((element) => {
      const properties: string[] = [];
      element.addEventListener('transitionrun', (event) => {
        if (event instanceof TransitionEvent && event.target === element && event.propertyName === 'opacity') {
          properties.push(event.propertyName);
        }
      });
      return properties;
    });

    await page.getByRole('link', { name: 'List', exact: true }).click();
    await expect(page).toHaveURL(/\/portfolio\/list\/$/);
    await expect.poll(() => fades.evaluate((properties) => properties.length)).toBe(1);
    await expect(stage).toHaveCSS('visibility', 'hidden');
    expect(await size()).toEqual(originalSize);

    await page.getByRole('link', { name: '3D', exact: true }).click();
    await expect(page).toHaveURL(/\/portfolio\/$/);
    await expect.poll(() => fades.evaluate((properties) => properties.length)).toBe(2);
    await expect(canvas.locator('canvas')).toBeVisible();
  });
});

test('a bee recites a different stanza when tapped again', async ({ page, hasTouch }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('apiary:intro-seen', '1');
    // Bees show their stanza silently: nothing may be read aloud.
    window.speechSynthesis.speak = () => sessionStorage.setItem('bee-spoke', '1');
  });
  await page.goto('./?quality=medium&shot=1');
  await waitForScene(page);

  const canvas = page.getByTestId('apiary-canvas').locator('canvas');
  // Shot mode freezes the flight paths, so the bee's screen position follows from the overview pose.
  const position = clearBeePosition((await canvas.boundingBox())!);
  const selectBee = () => hasTouch ? canvas.tap({ position }) : canvas.click({ position });
  await selectBee();
  const verse = page.getByTestId('bee-verse');
  await expect(verse).toBeVisible();
  const first = (await verse.textContent())!;
  expect(first.split('\n')).toHaveLength(4);
  expect(await page.evaluate(() => sessionStorage.getItem('bee-spoke'))).toBeNull();

  await selectBee();
  await expect(verse).not.toHaveText(first);
  await page.getByRole('button', { name: 'Close bee message' }).click();
  await expect(verse).toHaveCount(0);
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

test('another hive opens directly from its lowered lid', async ({ page, hasTouch }) => {
  await page.goto('hives/veni/?quality=medium');
  await waitForScene(page);

  const canvas = page.getByTestId('apiary-canvas').locator('canvas');
  const viewport = (await canvas.boundingBox())!;
  const camera = new PerspectiveCamera(30, viewport.width / viewport.height, 0.1, 140);
  const selected = apiary.find(({ hive }) => hive.slug === 'veni')!;
  const neighbour = apiary.find(({ hive }) => hive.slug === 'vanylven')!;
  const frame = presentedFrame(selected.radius, selected.tierHeights, selected.tierHeights.length - 1);
  const pose = focusPose(selected, frame, viewport, camera.fov, 'hive');
  camera.position.copy(pose.position);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
  const lid = new Vector3(neighbour.position[0], hiveCapHeight(neighbour.hive.type), neighbour.position[2]).project(camera);
  const point = { x: (lid.x + 1) * viewport.width / 2, y: (1 - lid.y) * viewport.height / 2 };

  if (hasTouch) await canvas.tap({ position: point });
  else await canvas.click({ position: point });
  await expect(page).toHaveURL(/\/hives\/vanylven\/$/);
  await expect(page.getByTestId('hive-panel').getByRole('heading', { level: 1, name: 'Vanylven kommune' })).toBeVisible();
});

test('hive pages are pre-rendered with their content', async ({ request }) => {
  const res = await request.get('hives/veni/');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toContain('Veni');
  expect(html).toContain('Current workplace');
  expect(html).toContain('IT Consultant');
  expect(html).toContain('Copilot Studio');
  expect(await (await request.get('hives/kpi/')).text()).not.toContain('Current workplace');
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

test('selecting an achievement opens its close-up and Escape returns to the hive', async ({ page }) => {
  await page.goto('hives/veni/?quality=medium');
  await waitForScene(page);
  const panel = page.getByTestId('hive-panel');
  const first = panel.getByRole('button', { name: /Builds business apps/ });
  const second = panel.getByRole('button', { name: /Designs and ships AI agents/ });
  const back = panel.getByRole('button', { name: 'Back to hive' });

  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await expect(back).toHaveCount(0);

  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(back).toBeVisible();

  await second.focus();
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  // The artwork carries the inscription. The panel button remains the accessible text.
  await expect(page.getByTestId('frame-caption')).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/hives\/veni\//);
  await expect(second).toHaveAttribute('aria-pressed', 'false');
  await expect(back).toHaveCount(0);

  await second.click();
  await back.click();
  await expect(back).toHaveCount(0);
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
