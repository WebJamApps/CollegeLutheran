import { test, expect, type Page } from '@playwright/test';
import axe from 'axe-core';

// Checks for the Volunteering page (design: "The Volunteering page"). Runs on both
// desktop and mobile (see playwright.config.ts projects). The page offers an email
// draft and a phone link to the church office. These tests read the link addresses and
// never open an email client, dial or send anything.

const ways = [
  ['Worship & Hospitality', 'Ushering, greeting visitors and hosting coffee hour.'],
  ['Altar Care', 'Helping prepare the altar for worship.'],
  ['Music Ministry', 'Singing in the choir, playing an instrument or joining the handbell ministry.'],
  ['Children & Youth', 'Teaching Sunday School and helping with youth activities.'],
  ['Community Outreach', 'Supporting hunger relief and serving our neighbors.'],
  ['Blood Drive', 'Donating blood or helping the church host a Red Cross blood drive.'],
  ['Quilting', 'Making quilts together with the Quilters Group.'],
];
const emailHref = 'mailto:office1@collegelutheran.org?subject=Interested%20in%20Volunteering';
const phoneHref = 'tel:5403894963';
// Every link in the card, in reading order.
const pageLinks = ['/music', '/family', '/youth', emailHref, phoneHref];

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

// Pin the Stewardship switch so the Giving group has a known list of pages.
async function mockPageContent(page: Page, stewardshipOn: boolean) {
  await page.route(/\/book\/one\?type=(home|youth|habitat|stewardship)PageContent(?:&|$)/, (route) => {
    const type = `${new URL(route.request().url()).searchParams.get('type')}`;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        title: '', _id: type, type, enabled: type === 'stewardshipPageContent' ? stewardshipOn : false,
      }),
    });
  });
}

const heading = (page: Page) => page.getByRole('heading', { level: 3, name: 'Giving Your Time and Talents' });
const card = (page: Page) => page.locator('.material-content');

test.describe('Volunteering page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/volunteering', { waitUntil: 'domcontentloaded' });
    await expect(heading(page)).toBeVisible();
  });

  test('shows the heading, tab title and invitation', async ({ page }) => {
    await expect(page).toHaveTitle('Volunteering | College Lutheran Church');
    await expect(page.getByText('Each of us has gifts to share. Whether you enjoy music, welcoming visitors, teaching our children '
      + 'or serving our neighbors, there is a place for you at College Lutheran Church.')).toBeVisible();
  });

  test('shows both sections and the seven ways to serve with their descriptions', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 4 })).toHaveText(['Ways to Serve', 'Get Involved']);
    const items = card(page).locator('ul > li');
    await expect(items).toHaveCount(7);
    await expect(items).toHaveText(ways.map(([term, text]) => `${term} — ${text}`));
    await expect(page.getByText(/We'd love to hear how you would like to share your time and talents\./)).toBeVisible();
  });

  test('links to the three ministry pages and leaves the other headings as plain text', async ({ page }) => {
    const hrefs = await card(page).locator('a').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(pageLinks);
    await expect(card(page).locator('ul a')).toHaveCount(3);
  });

  [['Music Ministry', '/music'], ['Children', '/family'], ['Youth', '/youth']].forEach(([name, path]) => {
    test(`the ${name} link opens ${path}`, async ({ page }) => {
      await card(page).getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('#header')).toBeVisible();
    });
  });

  test('the email button drafts a message to the office with the subject, and the phone link is the office number', async ({ page }) => {
    const email = card(page).getByRole('link', { name: 'Email the Church Office' });
    await expect(email).toBeVisible();
    await expect(email).toHaveClass(/MuiButton-contained/);
    const mail = new URL((await email.getAttribute('href'))!);
    expect(mail.protocol).toBe('mailto:');
    expect(mail.pathname).toBe('office1@collegelutheran.org');
    expect(mail.searchParams.get('subject')).toBe('Interested in Volunteering');
    const phone = card(page).getByRole('link', { name: '(540) 389-4963' });
    await expect(phone).toBeVisible();
    await expect(phone).toHaveAttribute('href', phoneHref);
  });

  test('uses the same phone number and email as the side menu', async ({ page }) => {
    const panel = await page.evaluate(() => ({
      phoneHref: document.querySelector('#sidebar .contact-panel a[href^="tel:"]')?.getAttribute('href'),
      phoneText: document.querySelector('#sidebar .contact-panel a[href^="tel:"]')?.textContent?.trim(),
      emailHref: document.querySelector('#sidebar .contact-panel a[href^="mailto:"]')?.getAttribute('href'),
      emailText: document.querySelector('#sidebar .contact-panel a[href^="mailto:"]')?.textContent?.trim(),
    }));
    const phone = card(page).locator('a[href^="tel:"]');
    const email = card(page).locator('a[href^="mailto:"]');
    expect(await phone.getAttribute('href')).toBe(panel.phoneHref);
    expect((await phone.textContent())?.trim()).toBe(panel.phoneText);
    expect((await email.getAttribute('href'))!.split('?')[0]).toBe(panel.emailHref);
    expect(panel.emailHref).toBe(`mailto:${panel.emailText}`);
  });

  test('collects no volunteer information', async ({ page }) => {
    await expect(card(page).locator('form, input, textarea, select')).toHaveCount(0);
  });

  test('keeps the page after a reload', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(heading(page)).toBeVisible();
    await expect(page).toHaveTitle('Volunteering | College Lutheran Church');
    await expect(card(page).locator('ul > li')).toHaveCount(7);
  });

  test('keyboard: Tab moves through every link in reading order', async ({ page }) => {
    await card(page).getByRole('link', { name: 'Music Ministry' }).focus();
    const visited: (string | null)[] = [];
    for (let i = 1; i < pageLinks.length; i += 1) {
      await page.keyboard.press('Tab');
      visited.push(await page.evaluate(() => document.activeElement?.getAttribute('href') ?? null));
    }
    expect(visited).toEqual(pageLinks.slice(1));
  });

  test('is one column and fits the screen, with the contact links wrapping on a narrow phone', async ({ page }) => {
    const width = page.viewportSize()?.width ?? 0;
    const lefts = await card(page).locator('ul > li').evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(2);
    const box = (await card(page).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width + 2);

    await page.setViewportSize({ width: 320, height: 700 });
    await expect(heading(page)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(2);
    const button = (await card(page).getByRole('link', { name: 'Email the Church Office' }).boundingBox())!;
    const phone = (await card(page).getByRole('link', { name: '(540) 389-4963' }).boundingBox())!;
    expect(button.x + button.width).toBeLessThanOrEqual(320 + 2);
    expect(phone.x + phone.width).toBeLessThanOrEqual(320 + 2);
  });
});

test.describe('Volunteering in the Giving menu', () => {
  test('the Giving group opens with the keyboard and Volunteering, its last link, leads to the page', async ({ page }) => {
    await mockPageContent(page, false);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await openMenuOnPhone(page);
    const giving = page.getByRole('button', { name: 'Giving' });
    await giving.focus();
    await page.keyboard.press('Enter');
    await expect(giving).toHaveAttribute('aria-expanded', 'true');
    const links = page.locator('#menu-group-giving').getByRole('link');
    await expect(links).toHaveText(['Offering', 'Planned Giving', 'Volunteering']);
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(links.last()).toBeFocused();
    await expect(links.last()).toHaveAttribute('href', '/volunteering');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/volunteering$/);
    await expect(heading(page)).toBeVisible();
  });
});

(['light', 'dark'] as const).forEach((mode) => {
  test.describe(`Volunteering page in ${mode} mode`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((m) => localStorage.setItem('clc-theme-preference', m), mode);
      await page.goto('/volunteering', { waitUntil: 'domcontentloaded' });
      await expect(heading(page)).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme-mode', mode);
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
