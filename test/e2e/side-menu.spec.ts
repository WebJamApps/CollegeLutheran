import { test, expect } from '@playwright/test';

test.use({ ignoreHTTPSErrors: true });

test.describe('side menu groups and interactions', () => {
  test('desktop: opens and folds a group and shows indented child links', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'desktop project only');
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // On home page, About Us group is initially collapsed
    const aboutUsButton = page.getByRole('button', { name: 'About Us' });
    await expect(aboutUsButton).toBeVisible();
    await expect(aboutUsButton).toHaveAttribute('aria-expanded', 'false');

    const aboutUsList = page.locator('#menu-group-about-us');
    await expect(aboutUsList).toBeHidden();

    // Click to open group
    await aboutUsButton.click();
    await expect(aboutUsButton).toHaveAttribute('aria-expanded', 'true');
    await expect(aboutUsList).toBeVisible();

    const beliefsLink = page.getByRole('link', { name: /Our Lutheran Beliefs/i });
    const historyLink = page.getByRole('link', { name: /History/i });
    await expect(beliefsLink).toBeVisible();
    await expect(historyLink).toBeVisible();
    await expect(historyLink).toHaveAttribute('href', '/history');

    // Click to fold group
    await aboutUsButton.click();
    await expect(aboutUsButton).toHaveAttribute('aria-expanded', 'false');
    await expect(aboutUsList).toBeHidden();
  });

  test('desktop: auto-opens the group containing the current route', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'desktop project only');
    await page.goto('/calendar', { waitUntil: 'domcontentloaded' });

    // Visiting /calendar auto-opens News & Events
    const newsEventsButton = page.getByRole('button', { name: 'News & Events' });
    await expect(newsEventsButton).toBeVisible();
    await expect(newsEventsButton).toHaveAttribute('aria-expanded', 'true');

    const calendarLink = page.getByRole('link', { name: /Calendar/i });
    await expect(calendarLink).toBeVisible();
    await expect(calendarLink).toHaveAttribute('href', '/calendar');
  });

  test('lists the five groups in order with Offering, Planned Giving and Volunteering under Giving only (CollegeLutheran#871)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.menu-group-button .group-name')).toHaveText([
      'About Us', 'Worship', 'People & Ministries', 'Giving', 'News & Events',
    ]);
    if (test.info().project.name === 'mobile') await page.locator('#mobilemenutoggle').click();

    const giving = page.getByRole('button', { name: 'Giving' });
    await expect(giving).toBeVisible();
    await expect(giving).toHaveAttribute('aria-expanded', 'false');
    await giving.click();
    await expect(giving).toHaveAttribute('aria-expanded', 'true');
    const givingLinks = page.locator('#menu-group-giving').getByRole('link');
    await expect(givingLinks.first()).toHaveText('Offering');
    await expect(givingLinks.first()).toHaveAttribute('href', '/offering');
    await expect(givingLinks.nth(1)).toHaveText('Planned Giving');
    await expect(givingLinks.nth(1)).toHaveAttribute('href', '/planned-giving');
    // Stewardship follows Planned Giving only while the office switch is on. Volunteering is always last.
    await expect(givingLinks.last()).toHaveText('Volunteering');
    await expect(givingLinks.last()).toHaveAttribute('href', '/volunteering');
    const givingNames = (await givingLinks.allTextContents()).map((name) => name.trim()).join(', ');
    expect(['Offering, Planned Giving, Volunteering', 'Offering, Planned Giving, Stewardship, Volunteering'])
      .toContain(givingNames);

    // Opening Worship and News & Events never shows a duplicate Giving link.
    await page.getByRole('button', { name: 'Worship' }).click();
    await page.getByRole('button', { name: 'News & Events' }).click();
    await expect(page.locator('#sidebar a[href="/offering"]')).toHaveCount(1);
    await expect(page.locator('#sidebar a[href="/planned-giving"]')).toHaveCount(1);
    await expect(page.locator('#sidebar a[href="/volunteering"]')).toHaveCount(1);
    await expect(page.locator('#sidebar a[href="/giving"], #sidebar a[href="/onlinegiving"]')).toHaveCount(0);
    await expect(page.locator('#menu-group-news-events a[href="/stewardship"]')).toHaveCount(0);
    expect(await page.locator('#sidebar a[href="/stewardship"]').count()).toBeLessThanOrEqual(1);
  });

  test('opens the Giving group when visiting the Offering page', async ({ page }) => {
    await page.goto('/offering', { waitUntil: 'domcontentloaded' });
    if (test.info().project.name === 'mobile') await page.locator('#mobilemenutoggle').click();
    const giving = page.getByRole('button', { name: 'Giving' });
    await expect(giving).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu-group-giving').getByRole('link', { name: 'Offering' })).toBeVisible();
  });

  test('opens the Giving group when visiting the Planned Giving page', async ({ page }) => {
    await page.goto('/planned-giving', { waitUntil: 'domcontentloaded' });
    if (test.info().project.name === 'mobile') await page.locator('#mobilemenutoggle').click();
    const giving = page.getByRole('button', { name: 'Giving' });
    await expect(giving).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu-group-giving').getByRole('link', { name: 'Planned Giving' })).toBeVisible();
  });

  [false, true].forEach((stewardshipOn) => {
    test(`keeps Volunteering last under Giving with Stewardship ${stewardshipOn ? 'on' : 'off'}`, async ({ page }) => {
      // Pin the office's Stewardship switch (the backend is not running in these tests).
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
      await page.goto('/volunteering', { waitUntil: 'domcontentloaded' });
      if (test.info().project.name === 'mobile') await page.locator('#mobilemenutoggle').click();
      await expect(page.getByRole('button', { name: 'Giving' })).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#menu-group-giving').getByRole('link')).toHaveText(
        stewardshipOn
          ? ['Offering', 'Planned Giving', 'Stewardship', 'Volunteering']
          : ['Offering', 'Planned Giving', 'Volunteering'],
      );
    });
  });

  test('mobile: opens drawer, group tap leaves drawer open, and page link tap closes drawer', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'mobile project only');
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const hamburger = page.locator('#mobilemenutoggle');
    await expect(hamburger).toBeVisible();

    const sidebar = page.locator('#sidebar');
    await expect(sidebar).toHaveClass(/close/);

    // Open mobile menu
    await hamburger.click();
    await expect(sidebar).toHaveClass(/open/);

    // Tap a group line (e.g. About Us)
    const aboutUsButton = page.getByRole('button', { name: 'About Us' });
    await expect(aboutUsButton).toBeVisible();
    await expect(aboutUsButton).toHaveAttribute('aria-expanded', 'false');

    // Tapping group line opens group and leaves drawer open
    await aboutUsButton.click();
    await expect(aboutUsButton).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar, 'drawer must remain open after tapping a group line').toHaveClass(/open/);

    const historyLink = page.getByRole('link', { name: /History/i });
    await expect(historyLink).toBeVisible();

    // Assert sub-item computed padding-left is 24px on mobile
    const historyItem = page.locator('.menu-item.menu-sub-item', { has: historyLink });
    const historyPaddingLeft = await historyItem.evaluate((el) => window.getComputedStyle(el).paddingLeft);
    expect(historyPaddingLeft).toBe('24px');

    // Tapping group line again folds group and still leaves drawer open
    await aboutUsButton.click();
    await expect(aboutUsButton).toHaveAttribute('aria-expanded', 'false');
    await expect(sidebar, 'drawer must remain open after folding a group line').toHaveClass(/open/);

    // Open group again and click a page link
    await aboutUsButton.click();
    await expect(historyLink).toBeVisible();

    // Tapping page link closes drawer
    await historyLink.click();
    await expect(sidebar, 'drawer must close after tapping a page link').toHaveClass(/close/);
    await expect(page).toHaveURL(/\/history$/);
  });
});
