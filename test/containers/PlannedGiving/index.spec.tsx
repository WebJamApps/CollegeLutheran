import { render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { makeCollegeLutheranTheme } from 'src/App/theme';
import commonUtils from 'src/lib/commonUtils';
import { PlannedGiving } from 'src/containers/PlannedGiving';

// The page copy and every link address come from the design document
// (collegelutheran-website-updates-design.md, "The Planned Giving page").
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
const waysLinks = [
  ['Wills and trusts', 'wills-and-living-trusts'],
  ['Life insurance and retirement accounts', 'beneficiary-designations'],
  ['Donor-advised funds', 'donor-advised-funds'],
  ['Named endowment funds', 'named-endowment-funds'],
  ['securities', 'appreciated-securities'],
  ['real estate', 'real-estate'],
  ['Qualified charitable distributions', 'give-from-your-ira'],
  ['Charitable gift annuities', 'charitable-gift-annuities'],
  ['Charitable remainder trusts', 'charitable-remainder-trusts'],
].map(([name, path]) => [name, `${foundation}${path}`]);

const renderPage = (mode: 'light' | 'dark' = 'light') => render(
  <ThemeProvider theme={makeCollegeLutheranTheme(mode)}>
    <PlannedGiving />
  </ThemeProvider>,
);

describe('PlannedGiving', () => {
  it('sets the browser tab title and scrolls to the top', () => {
    const spy = vi.spyOn(commonUtils, 'setTitleAndScroll');
    renderPage();
    expect(spy).toHaveBeenCalledWith('Planned Giving', window.screen.width);
    expect(document.title).toBe('Planned Giving | College Lutheran Church');
  });

  it('shows the heading, subtitle and introduction', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 3, name: 'Planned Giving' })).toBeTruthy();
    expect(screen.getByText('Leaving a Legacy of Faith').tagName).toBe('EM');
    expect(screen.getByText(/^Through planned giving, you can help sustain the ministries of College Lutheran Church for generations to\s+come\./)
      .textContent).toMatch(/commitment to sharing God's\s+love\.$/);
  });

  it('shows the three sections under their own headings', () => {
    renderPage();
    expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual([
      'Ways to Give', 'Our Partnership with the ELCA Foundation', 'Let\'s Start a Conversation',
    ]);
  });

  it('lists the eight ways to give in one column, each with its explanation', () => {
    renderPage();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(ways.map(([term, text]) => `${term} — ${text}`));
  });

  it('starts the list below the picture', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Ways to Give' }).style.clear).toBe('both');
  });

  it('links each subject to its ELCA Foundation page', () => {
    renderPage();
    const links = within(screen.getByRole('list')).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(waysLinks);
  });

  it('explains the partnership and links the donor-directed distribution agreement', () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'donor-directed distribution agreement' });
    expect(link.getAttribute('href')).toBe(`${foundation}donor-directed-distribution-agreements`);
    expect(link.parentElement?.textContent).toMatch(/^The ELCA Foundation helps people and congregations plan gifts that reflect their faith\./);
    expect(link.parentElement?.textContent).toMatch(/ask about a donor-directed distribution agreement\.$/);
  });

  it('gives the planner’s phone, email, directory and Foundation links', () => {
    renderPage();
    expect(screen.getByText(/Talk with Sister Marianne Brock, the ELCA Foundation gift planner for\s+the Virginia Synod\./)).toBeTruthy();
    expect(screen.getByRole('link', { name: '717-574-9066' }).getAttribute('href')).toBe('tel:+17175749066');
    expect(screen.getByRole('link', { name: 'Marianne.Brock@elca.org' }).getAttribute('href')).toBe('mailto:Marianne.Brock@elca.org');
    expect(screen.getByRole('link', { name: 'Find a regional gift planner' }).getAttribute('href')).toBe(`${foundation}contact-us`);
    // @mui/material is mocked in unit tests (test/vitest.setup.ts), so this checks what the page asks of
    // the button. The browser test checks the real link and its button style.
    const button = screen.getByText('Visit the ELCA Foundation');
    expect(button.getAttribute('href')).toBe(foundation);
    expect(button.getAttribute('variant')).toBe('contained');
  });

  it('lets the contact links wrap', () => {
    renderPage();
    const line = screen.getByRole('link', { name: '717-574-9066' }).parentElement!;
    expect(line.style.overflowWrap).toBe('anywhere');
    expect(line.contains(screen.getByRole('link', { name: 'Marianne.Brock@elca.org' }))).toBe(true);
  });

  it('sends visitors only to the ELCA Foundation, the phone and email, with no PDF or form', () => {
    const { container } = renderPage();
    const hrefs = Array.from(container.querySelectorAll('[href]'), (el) => el.getAttribute('href') ?? '');
    expect(hrefs).toHaveLength(waysLinks.length + 5);
    hrefs.filter((href) => !/^(tel|mailto):/.test(href)).forEach((href) => {
      expect(href.startsWith(foundation)).toBe(true);
      expect(href).not.toMatch(/\.pdf/i);
    });
    expect(container.querySelector('form, input, textarea, select, [download]')).toBeNull();
  });

  it.each([
    ['light', '/clc-building-light.jpg'],
    ['dark', '/clc-building-dark.jpg'],
  ] as const)('shows the %s church photograph', (mode, src) => {
    renderPage(mode);
    const image = screen.getByAltText('College Lutheran Church building, aerial view at sunset');
    expect(image.getAttribute('src')).toBe(src);
    expect(image.className).toBe('history-picture');
  });
});
