// The church office's phone number and email. The side menu's contact panel and the
// Volunteering page both read these, so a change of number or address reaches both.
export const officeContact = {
  phone: '(540) 389-4963',
  phoneHref: 'tel:5403894963',
  email: 'office1@collegelutheran.org',
};

// A link that opens an email draft to the office. The visitor chooses whether to send it.
export function officeMailto(subject?: string): string {
  const base = `mailto:${officeContact.email}`;
  return subject ? `${base}?subject=${encodeURIComponent(subject)}` : base;
}
