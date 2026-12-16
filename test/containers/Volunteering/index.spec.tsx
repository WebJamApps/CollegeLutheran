import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import commonUtils from 'src/lib/commonUtils';
import { officeContact, officeMailto } from 'src/lib/officeContact';
import { Volunteering } from 'src/containers/Volunteering';

// The page copy comes from the design document (collegelutheran-website-updates-design.md,
// "The Volunteering page").
const ways = [
  ['Worship & Hospitality', 'Ushering, greeting visitors and hosting coffee hour.'],
  ['Altar Care', 'Helping prepare the altar for worship.'],
  ['Music Ministry', 'Singing in the choir, playing an instrument or joining the handbell ministry.'],
  ['Children & Youth', 'Teaching Sunday School and helping with youth activities.'],
  ['Community Outreach', 'Supporting hunger relief and serving our neighbors.'],
  ['Blood Drive', 'Donating blood or helping the church host a Red Cross blood drive.'],
  ['Quilting', 'Making quilts together with the Quilters Group.'],
];

const renderPage = () => render(
  <MemoryRouter>
    <Volunteering />
  </MemoryRouter>,
);

describe('Volunteering', () => {
  it('sets the browser tab title and scrolls to the top', () => {
    const spy = vi.spyOn(commonUtils, 'setTitleAndScroll');
    renderPage();
    expect(spy).toHaveBeenCalledWith('Volunteering', window.screen.width);
    expect(document.title).toBe('Volunteering | College Lutheran Church');
  });

  it('shows the heading and the invitation', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 3, name: 'Giving Your Time and Talents' })).toBeTruthy();
    expect(screen.getByText('Each of us has gifts to share. Whether you enjoy music, welcoming visitors, teaching our children '
      + 'or serving our neighbors, there is a place for you at College Lutheran Church.')).toBeTruthy();
  });

  it('shows the two sections under their own headings', () => {
    renderPage();
    expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['Ways to Serve', 'Get Involved']);
  });

  it('lists the seven ways to serve in one column, each with its description', () => {
    renderPage();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(ways.map(([term, text]) => `${term} — ${text}`));
  });

  it('links only Music Ministry, Children and Youth, and leaves the other headings as plain text', () => {
    renderPage();
    const links = within(screen.getByRole('list')).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Music Ministry', '/music'],
      ['Children', '/family'],
      ['Youth', '/youth'],
    ]);
  });

  it('invites visitors to contact the office', () => {
    renderPage();
    expect(screen.getByText('We\'d love to hear how you would like to share your time and talents. Contact our church office '
      + 'to learn more about getting involved.')).toBeTruthy();
  });

  it('offers an email draft to the office with the subject "Interested in Volunteering"', () => {
    renderPage();
    // @mui/material is mocked in unit tests (test/vitest.setup.ts), so this checks what the page asks of the
    // button. The browser test checks the real link and its button style.
    const button = screen.getByText('Email the Church Office');
    const href = button.getAttribute('href')!;
    expect(href).toBe(officeMailto('Interested in Volunteering'));
    const mail = new URL(href);
    expect(mail.protocol).toBe('mailto:');
    expect(mail.pathname).toBe(officeContact.email);
    expect(mail.searchParams.get('subject')).toBe('Interested in Volunteering');
    expect(button.getAttribute('variant')).toBe('contained');
  });

  it('offers the office phone number as a phone link', () => {
    renderPage();
    const phone = screen.getByRole('link', { name: officeContact.phone });
    expect(phone.getAttribute('href')).toBe(officeContact.phoneHref);
  });

  it('collects no volunteer information', () => {
    const { container } = renderPage();
    expect(container.querySelector('form, input, textarea, select')).toBeNull();
  });
});

describe('officeContact', () => {
  it('holds the office phone number and email the side menu shows', () => {
    expect(officeContact).toEqual({
      phone: '(540) 389-4963',
      phoneHref: 'tel:5403894963',
      email: 'office1@collegelutheran.org',
    });
  });

  it('builds a plain email link without a subject', () => {
    expect(officeMailto()).toBe('mailto:office1@collegelutheran.org');
  });

  it('encodes the subject so it decodes back to what was given', () => {
    const subject = 'Questions & ideas? Yes/no';
    const href = officeMailto(subject);
    expect(href).toBe('mailto:office1@collegelutheran.org?subject=Questions%20%26%20ideas%3F%20Yes%2Fno');
    expect(new URL(href).searchParams.get('subject')).toBe(subject);
  });
});
