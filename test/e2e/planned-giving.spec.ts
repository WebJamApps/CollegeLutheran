import { test, expect, type Page } from '@playwright/test';
import axe from 'axe-core';

// Checks for the Planned Giving page (design: "The Planned Giving page"). Runs on
// both desktop and mobile (see playwright.config.ts projects). The page links to
// the ELCA Foundation, a phone number and an email address. These tests read the
// link addresses and never follow them, dial or send, and they fail if the page
// asks an ELCA server for anything while it loads.

const foundation = 'https://foundation.elca.org/';
const ways = [
  ['Wills and trusts', 'You can leave College Lutheran a specific amount or a share of your estate through your will or living trust.'],
  ['Life insurance and retirement accounts', 'You can name the church as a beneficiary to receive all or part of a life insurance benefit or'
    + ' retirement account after your death.'],
  ['Donor-advised funds', 'If you have a donor-advised fund, you can recommend a grant to support the church’s ministries.'],
  ['Named endowment funds', 'A fund in your name or in memory of someone you love can provide ongoing support for a ministry you choose.'],
  ['Cash, securities and real estate', 'Ask a gift planner about giving money, shares of stock or property to support the work of the church.'],
  ['Qualified charitable distributions', 'If you qualify, you can ask your individual retirement account (IRA) administrator to send a gift directly'
    + ' to an eligible charity.'],
  ['Charitable gift annuities', 'In exchange for a gift, the Foundation makes fixed payments for life. The balance supports the ministries you'
    + ' choose.'],
  ['Charitable remainder trusts', 'A trust can provide income to you or others for a set period or for life. What remains then goes to the'
    + ' ministries you choose.'],
];
// Every link on the page in reading order: the eight entries (the cash entry has two), the
// partnership link, then the planner's phone, email, directory and the Foundation home page.
const pageLinks = [
  'wills-and-living-trusts', 'beneficiary-designations', 'donor-advised-funds', 'named-endowment-funds',
  'appreciated-securities', 'real-estate', 'give-from-your-ira', 'charitable-gift-annuities',
  'charitable-remainder-trusts', 'donor-directed-distribution-agreements',
].map((path) => `${foundation}${path}`).concat([
  'tel:+17175749066', 'mailto:Marianne.Brock@elca.org', `${foundation}contact-us`, foundation,
]);

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 700;

async function openMenuOnPhone(page: Page) {
  if (!isMobile(page)) return;
  await page.locator('#mobilemenutoggle').click();
  await expect(page.locator('#sidebar')).toHaveClass(/open/);
}

async function horizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.scrollingElement || document.documentElement;
    const block = document.getElementById('contentBlock')!;
    return Math.max(doc.scrollWidth - doc.clientWidth, block.scrollWidth - block.clientWidth);
  });
}

const heading = (page: Page) => page.getByRole('heading', { level: 3, name: 'Planned Giving' });

test.describe('Planned Giving page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/planned-giving', { waitUntil: 'domcontentloaded' });
    await expect(heading(page)).toBeVisible();
  });

  test('shows the heading, tab title, subtitle and introduction', async ({ page }) => {
    await expect(page).toHaveTitle('Planned Giving | College Lutheran Church');
    await expect(page.locator('em', { hasText: 'Leaving a Legacy of Faith' })).toBeVisible();
    await expect(page.getByText(/Through planned giving, you can help sustain the ministries of College Lutheran Church/))
      .toContainText('A planned gift is a lasting expression of your faith, generosity and commitment to sharing God\'s love.');
  });

  test('shows the three sections and the eight ways to give with their explanations', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 4 })).toHaveText([
      'Ways to Give', 'Our Partnership with the ELCA Foundation', 'Let\'s Start a Conversation',
    ]);
    const items = page.locator('.material-content ul > li');
    await expect(items).toHaveCount(8);
    await expect(items).toHaveText(ways.map(([term, text]) => `${term} — ${text}`));
    await expect(page.getByText(/The ELCA Foundation helps people and congregations plan gifts/)).toBeVisible();
    await expect(page.getByText(/Talk with Sister Marianne Brock, the ELCA Foundation gift planner for the Virginia Synod\./))
      .toBeVisible();
  });

  test('links to the right addresses, with no PDF, and the Foundation link is a button', async ({ page }) => {
    const hrefs = await page.locator('.material-content a').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(pageLinks);
    expect(hrefs.join(' ')).not.toMatch(/\.pdf/i);
    const button = page.getByRole('link', { name: 'Visit the ELCA Foundation' });
    await expect(button).toBeVisible();
    await expect(button).toHaveClass(/MuiButton-contained/);
    await expect(page.getByRole('link', { name: '717-574-9066' })).toHaveAttribute('href', 'tel:+17175749066');
    await expect(page.getByRole('link', { name: 'Marianne.Brock@elca.org' }))
      .toHaveAttribute('href', 'mailto:Marianne.Brock@elca.org');
  });

  test('keeps the page after a reload', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(heading(page)).toBeVisible();
    await expect(page).toHaveTitle('Planned Giving | College Lutheran Church');
    await expect(page.locator('.material-content ul > li')).toHaveCount(8);
  });

  test('asks no ELCA server for anything while it loads', async ({ page }) => {
    const outside: string[] = [];
    page.on('request', (request) => {
      if (/(^|\.)elca\.org$/.test(new URL(request.url()).hostname)) outside.push(request.url());
    });
    await page.reload({ waitUntil: 'load' });
    await expect(heading(page)).toBeVisible();
    expect(outside).toEqual([]);
  });

  test('keyboard: Tab moves through every link in reading order', async ({ page }) => {
    await page.getByRole('link', { name: 'Wills and trusts' }).focus();
    const visited: (string | null)[] = [];
    for (let i = 1; i < pageLinks.length; i += 1) {
      await page.keyboard.press('Tab');
      visited.push(await page.evaluate(() => document.activeElement?.getAttribute('href') ?? null));
    }
    expect(visited).toEqual(pageLinks.slice(1));
  });

  test('desktop: the picture floats right and the list starts below it', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'desktop project only');
    const picture = page.locator('img.history-picture');
    await expect(picture).toHaveCSS('float', 'right');
    await expect(picture).toHaveCSS('shape-outside', 'ellipse(48% 50% at 50% 50%)');
    await expect(picture).toHaveCSS('shape-margin', '7px');
    const pictureBox = (await picture.boundingBox())!;
    const cardBox = (await page.locator('.material-content').boundingBox())!;
    expect(pictureBox.x + pictureBox.width).toBeGreaterThan(cardBox.x + (cardBox.width / 2));
    const waysBox = (await page.getByRole('heading', { name: 'Ways to Give' }).boundingBox())!;
    expect(waysBox.y).toBeGreaterThanOrEqual(pictureBox.y + pictureBox.height - 1);
  });

  test('phone: the picture sits above the text, centered, and the list is one column', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'mobile project only');
    const picture = page.locator('img.history-picture');
    await expect(picture).toHaveCSS('float', 'none');
    await expect(picture).toHaveCSS('shape-outside', 'none');
    const pictureBox = (await picture.boundingBox())!;
    const cardBox = (await page.locator('.material-content').boundingBox())!;
    const subtitleBox = (await page.locator('em', { hasText: 'Leaving a Legacy of Faith' }).boundingBox())!;
    expect(pictureBox.y + pictureBox.height).toBeLessThanOrEqual(subtitleBox.y + 2);
    expect(Math.abs((pictureBox.x + (pictureBox.width / 2)) - (cardBox.x + (cardBox.width / 2)))).toBeLessThanOrEqual(5);
    const lefts = await page.locator('.material-content ul > li').evaluateAll((items) => items.map((li) => li.getBoundingClientRect().left));
    expect(new Set(lefts.map((left) => Math.round(left))).size).toBe(1);
  });

  test('fits the screen, and the contact links wrap on a narrow phone', async ({ page }) => {
    const width = page.viewportSize()?.width ?? 0;
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(2);
    const card = (await page.locator('.material-content').boundingBox())!;
    expect(card.x + card.width).toBeLessThanOrEqual(width + 2);

    await page.setViewportSize({ width: 320, height: 700 });
    await expect(heading(page)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(2);
    const email = (await page.getByRole('link', { name: 'Marianne.Brock@elca.org' }).boundingBox())!;
    expect(email.x + email.width).toBeLessThanOrEqual(320 + 2);
    const button = (await page.getByRole('link', { name: 'Visit the ELCA Foundation' }).boundingBox())!;
    expect(button.x + button.width).toBeLessThanOrEqual(320 + 2);
  });
});

test.describe('Planned Giving in the Giving menu', () => {
  test('the Giving group opens with the keyboard and leads to the page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await openMenuOnPhone(page);
    const giving = page.getByRole('button', { name: 'Giving' });
    await giving.focus();
    await page.keyboard.press('Enter');
    await expect(giving).toHaveAttribute('aria-expanded', 'true');
    const links = page.locator('#menu-group-giving').getByRole('link');
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
    await expect(links.first()).toHaveText('Offering');
    await page.keyboard.press('Tab');
    await expect(links.nth(1)).toBeFocused();
    await expect(links.nth(1)).toHaveText('Planned Giving');
    await expect(links.nth(1)).toHaveAttribute('href', '/planned-giving');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/planned-giving$/);
    await expect(heading(page)).toBeVisible();
  });
});

(['light', 'dark'] as const).forEach((mode) => {
  test.describe(`Planned Giving page in ${mode} mode`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((m) => localStorage.setItem('clc-theme-preference', m), mode);
      await page.goto('/planned-giving', { waitUntil: 'domcontentloaded' });
      await expect(heading(page)).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme-mode', mode);
    });

    test(`shows the ${mode} church photograph`, async ({ page }) => {
      const picture = page.locator('img.history-picture');
      await expect(picture).toHaveAttribute('src', `/clc-building-${mode}.jpg`);
      await expect(picture).toHaveAttribute('alt', 'College Lutheran Church building, aerial view at sunset');
      await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
    });

    test('has no axe violations', async ({ page }) => {
      await page.addScriptTag({ content: axe.source });
      const violations = await page.evaluate(async () => {
        const results = await (window as unknown as { axe: typeof axe }).axe.run(document);
        return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      });
      expect(violations).toEqual([]);
    });
  });
});
