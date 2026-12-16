import { test, expect, type Page } from '@playwright/test';
import axe from 'axe-core';

// Regression tests for the Offering page (formerly Giving) and the printed
// giving addresses that lead to it (CollegeLutheran#871). Runs on both desktop
// and mobile (see playwright.config.ts projects). Guards the bug Maria reported
// on her phone: the Breeze give form iframe was pinned to a fixed 800px width in
// CSS (.giving-iframe in styles.scss), so on a ~393px phone it rendered 800px
// wide and got clipped to a centered slice — the form ran off both edges and was
// unusable. The Breeze form is a cross-origin iframe, so we assert on its
// box/fit, not its contents. No test ever submits a gift.

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 700;

async function openMenuOnPhone(page: Page) {
  if (!isMobile(page)) return;
  await page.locator('#mobilemenutoggle').click();
  await expect(page.locator('#sidebar')).toHaveClass(/open/);
}

const pathOf = (page: Page) => {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}${url.hash}`;
};

test.describe('Offering page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/offering', { waitUntil: 'domcontentloaded' });
  });

  test('renders the heading, browser title and Breeze form', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Offering' })).toBeVisible();
    await expect(page).toHaveTitle('Offering | College Lutheran Church');
    const form = page.locator('iframe.giving-iframe');
    await expect(form).toBeVisible();
    await expect(form).toHaveAttribute('title', 'Online offering');
    await expect(form).toHaveAttribute('src', /breezechms\.com/);
  });

  test('shows the Offering link under the open Giving group', async ({ page }) => {
    await openMenuOnPhone(page);
    const giving = page.getByRole('button', { name: 'Giving' });
    await expect(giving).toHaveAttribute('aria-expanded', 'true');
    const offering = page.locator('#menu-group-giving').getByRole('link', { name: 'Offering' });
    await expect(offering).toBeVisible();
    await expect(offering).toHaveAttribute('href', '/offering');
  });

  test('has no horizontal overflow', async ({ page }) => {
    // The clipped 800px iframe used to push content off-screen on a phone.
    const overflow = await page.evaluate(() => {
      const el = document.scrollingElement || document.documentElement;
      return el.scrollWidth - el.clientWidth;
    });
    expect(overflow, `unexpected horizontal overflow of ${overflow}px`).toBeLessThanOrEqual(2);
  });

  test('the give form iframe fits within the viewport width', async ({ page }) => {
    // Core regression guard: the iframe must never be wider than the screen, and
    // its right edge must stay inside the viewport (it used to start at a negative
    // x and overflow on the right, clipping the form on both sides).
    const viewport = page.viewportSize();
    const width = viewport?.width ?? 0;
    const box = await page.locator('iframe.giving-iframe').boundingBox();
    expect(box, 'giving iframe has no layout box').not.toBeNull();
    const left = box?.x ?? Number.NaN;
    const right = box ? box.x + box.width : Number.NaN;
    expect(left, 'giving iframe starts off the left edge').toBeGreaterThanOrEqual(-2);
    expect(right, `giving iframe (width ${Math.round(box?.width ?? 0)}) overflows the ${width}px viewport`)
      .toBeLessThanOrEqual(width + 2);
  });
});

test.describe('Offering page accessibility', () => {
  (['light', 'dark'] as const).forEach((mode) => {
    test(`has no axe violations in ${mode} mode`, async ({ page }) => {
      await page.addInitScript((m) => localStorage.setItem('clc-theme-preference', m), mode);
      await page.goto('/offering', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: 'Offering' })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme-mode', mode);
      await page.addScriptTag({ content: axe.source });
      // The Breeze form is a cross-origin frame we do not control. The whole
      // page is checked here, so the page-level rules the jsdom suite
      // (test/App/a11y.spec.tsx) cannot run, such as `region` (landmarks) and
      // contrast, run here.
      const violations = await page.evaluate(async () => {
        const results = await (window as unknown as { axe: typeof axe }).axe.run(document, {
          iframes: false,
        });
        return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      });
      expect(violations).toEqual([]);
    });
  });
});

test.describe('printed giving addresses', () => {
  [
    '/giving', '/giving/', '/Giving', '/Giving/',
    '/onlinegiving', '/onlinegiving/', '/OnlineGiving', '/OnlineGiving/',
  ].forEach((address) => {
    test(`${address} goes to /offering`, async ({ page }) => {
      await page.goto(address, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL((url) => url.pathname === '/offering' && !url.search && !url.hash);
      await expect(page.getByRole('heading', { name: 'Offering' })).toBeVisible();
    });
  });

  [
    ['/giving?source=bulletin', '/offering?source=bulletin'],
    ['/onlinegiving?source=a%20b&source=c', '/offering?source=a%20b&source=c'],
    ['/giving?source=bulletin#form', '/offering?source=bulletin#form'],
  ].forEach(([address, expected]) => {
    test(`${address} keeps its query and fragment`, async ({ page }) => {
      await page.goto(address, { waitUntil: 'domcontentloaded' });
      await expect.poll(() => pathOf(page)).toBe(expected);
      await expect(page.getByRole('heading', { name: 'Offering' })).toBeVisible();
    });
  });

  test('/offering shows the form without a redirect', async ({ page }) => {
    const response = await page.goto('/offering', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()).toBeNull();
    await expect(page.locator('iframe.giving-iframe')).toBeVisible();
    expect(pathOf(page)).toBe('/offering');
  });

  ['/giving-extra', '/giving/extra', '/planned-giving'].forEach((address) => {
    test(`${address} is not an old giving address`, async ({ page }) => {
      await page.goto(address, { waitUntil: 'domcontentloaded' });
      // The app settles on a route other than the Offering page.
      await expect(page.locator('#App')).toBeAttached();
      await expect(page.getByRole('heading', { name: 'Offering' })).toHaveCount(0);
      expect(new URL(page.url()).pathname).not.toBe('/offering');
    });
  });

  test('Back returns to the previous page without passing through the redirect', async ({ page }) => {
    await page.goto('/history', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle('History | College Lutheran Church');
    await page.goto('/giving', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/offering$/);
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/history$/);
  });

  test('the form keeps its phone layout after a printed address', async ({ page }) => {
    await page.goto('/onlinegiving', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/offering$/);
    const width = page.viewportSize()?.width ?? 0;
    const box = await page.locator('iframe.giving-iframe').boundingBox();
    expect(box, 'giving iframe has no layout box').not.toBeNull();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width + 2);
  });

  // The Express server answers the printed addresses itself, before the app loads.
  ['/giving', '/onlinegiving'].forEach((address) => {
    (['GET', 'HEAD'] as const).forEach((method) => {
      test(`${method} ${address} answers with a permanent redirect to /offering`, async ({ request }) => {
        const response = await request.fetch(`${address}?source=bulletin`, { method, maxRedirects: 0 });
        expect(response.status()).toBe(301);
        expect(response.headers().location).toBe('/offering?source=bulletin');
      });
    });

    test(`the browser follows the server redirect from ${address}`, async ({ page }) => {
      const response = await page.goto(address, { waitUntil: 'domcontentloaded' });
      const first = response?.request().redirectedFrom();
      expect(first && new URL(first.url()).pathname).toBe(address);
      expect((await first?.response())?.status()).toBe(301);
      await expect(page.getByRole('heading', { name: 'Offering' })).toBeVisible();
    });
  });
});
