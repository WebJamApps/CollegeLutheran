import { test, expect, type Page } from '@playwright/test';

test.use({ ignoreHTTPSErrors: true });

const SHORT_LINE = 'Worship Service Every Sunday at 10 am';
const LONG_LINE = 'W'.repeat(80);

// Where the header line sits relative to the subtitle. Both boxes are read together on every
// poll, so a late response, font swap or placement re-render is waited out, never compared.
async function linePlacement(page: Page): Promise<'above' | 'under' | 'overlapping' | 'missing'> {
  const subtitle = await page.locator('.subTitle').boundingBox();
  const line = await page.locator('.header-line').boundingBox();
  if (!subtitle || !line) return 'missing';
  if (line.y >= subtitle.y + subtitle.height) return 'under';
  if (line.y + line.height < subtitle.y) return 'above';
  return 'overlapping';
}

async function expectLine(page: Page, text: string, placement: 'above' | 'under') {
  await expect(page.locator('.header-line')).toHaveText(text);
  await expect.poll(() => linePlacement(page)).toBe(placement);
}

test.beforeEach(async ({ page }) => {
  await page.route(/\/book\/one\?type=headerLineContent(?:&|$)/, (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ title: SHORT_LINE, type: 'headerLineContent', _id: 'header-line-test' }),
  }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
});

test('shows the header line in gold on the wide header row', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'wide-header test (desktop project only)');

  const line = page.locator('.header-line');
  await expectLine(page, SHORT_LINE, 'above');
  await expect(line).toHaveCSS('font-weight', '700');
  await expect(line).toHaveCSS('color', 'rgb(244, 192, 14)');
  await expect(line).toHaveCSS('font-size', '15px');
  await expect(page.locator('.subTitle')).toHaveCSS('font-style', 'italic');
  await expect(page.locator('.subTitle')).toHaveCSS('font-size', '16px');
});

test('moves a longer line under the subtitle before a shorter line at the same desktop width', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'wide-header test (desktop project only)');
  await page.setViewportSize({ width: 900, height: 720 });
  await page.unroute(/\/book\/one\?type=headerLineContent(?:&|$)/);
  await page.route(/\/book\/one\?type=headerLineContent(?:&|$)/, (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ title: LONG_LINE, type: 'headerLineContent', _id: 'long-header-line' }),
  }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expectLine(page, LONG_LINE, 'under');

  await page.unroute(/\/book\/one\?type=headerLineContent(?:&|$)/);
  await page.route(/\/book\/one\?type=headerLineContent(?:&|$)/, (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ title: SHORT_LINE, type: 'headerLineContent', _id: 'short-header-line' }),
  }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expectLine(page, SHORT_LINE, 'above');
});

test('places the header line after the subtitle on phones', async ({ page }) => {
  test.skip(test.info().project.name !== 'mobile', 'phone-header test (mobile project only)');

  const line = page.locator('.header-line');
  await expectLine(page, SHORT_LINE, 'under');
  await expect(page.locator('.subTitle')).toHaveCSS('font-size', '13px');
  await expect(line).toHaveCSS('font-size', '12px');
});
