import { ReactNode } from 'react';
import { Button } from '@mui/material';
import { useTheme } from '@mui/material/styles';

const foundation = 'https://foundation.elca.org/';
const foundationLink = (path: string, name: string) => <a href={`${foundation}${path}`}>{name}</a>;

const waysToGive: { key: string, term: ReactNode, text: string }[] = [
  {
    key: 'wills',
    term: foundationLink('wills-and-living-trusts', 'Wills and trusts'),
    text: 'You can leave College Lutheran a specific amount or a share of your estate through your will or living trust.',
  },
  {
    key: 'beneficiary',
    term: foundationLink('beneficiary-designations', 'Life insurance and retirement accounts'),
    text: 'You can name the church as a beneficiary to receive all or part of a life insurance benefit or retirement account after your death.',
  },
  {
    key: 'donor-advised',
    term: foundationLink('donor-advised-funds', 'Donor-advised funds'),
    text: 'If you have a donor-advised fund, you can recommend a grant to support the church’s ministries.',
  },
  {
    key: 'endowment',
    term: foundationLink('named-endowment-funds', 'Named endowment funds'),
    text: 'A fund in your name or in memory of someone you love can provide ongoing support for a ministry you choose.',
  },
  {
    key: 'cash',
    term: <>Cash, {foundationLink('appreciated-securities', 'securities')} and {foundationLink('real-estate', 'real estate')}</>,
    text: 'Ask a gift planner about giving money, shares of stock or property to support the work of the church.',
  },
  {
    key: 'ira',
    term: foundationLink('give-from-your-ira', 'Qualified charitable distributions'),
    text: 'If you qualify, you can ask your individual retirement account (IRA) administrator to send a gift directly to an eligible charity.',
  },
  {
    key: 'annuities',
    term: foundationLink('charitable-gift-annuities', 'Charitable gift annuities'),
    text: 'In exchange for a gift, the Foundation makes fixed payments for life. The balance supports the ministries you choose.',
  },
  {
    key: 'remainder',
    term: foundationLink('charitable-remainder-trusts', 'Charitable remainder trusts'),
    text: 'A trust can provide income to you or others for a set period or for life. What remains then goes to the ministries you choose.',
  },
];

const PlannedGivingContent = () => {
  const theme = useTheme();
  const imageSrc = theme.palette.mode === 'dark' ? '/clc-building-dark.jpg' : '/clc-building-light.jpg';

  return (
    <div className="page-content">
      <div className="container-fluid">
        <p style={{ fontSize: '4pt', margin: '0' }}>&nbsp;</p>
        <div className="material-content elevation3" style={{ maxWidth: '998px', margin: 'auto' }}>
          <h3 style={{ paddingTop: '12px', paddingBottom: '0px', marginBottom: '4px' }}>Planned Giving</h3>
          <img
            className="history-picture"
            src={imageSrc}
            alt="College Lutheran Church building, aerial view at sunset"
          />
          <p><em>Leaving a Legacy of Faith</em></p>
          <p>
            Through planned giving, you can help sustain the ministries of College Lutheran Church for generations to
            come. A planned gift is a lasting expression of your faith, generosity and commitment to sharing God&apos;s
            love.
          </p>
          <h4 style={{ clear: 'both' }}>Ways to Give</h4>
          <ul>
            {waysToGive.map(({ key, term, text }) => (
              <li key={key}>
                <strong>{term}</strong>
                {' — '}
                {text}
              </li>
            ))}
          </ul>
          <h4>Our Partnership with the ELCA Foundation</h4>
          <p>
            The ELCA Foundation helps people and congregations plan gifts that reflect their faith. A regional gift
            planner can listen to what matters to you, explain the choices and help you explore ways to support College
            Lutheran Church. If you want to remember several ministries in your plans, ask about a
            {' '}
            {foundationLink('donor-directed-distribution-agreements', 'donor-directed distribution agreement')}
            .
          </p>
          <h4>Let&apos;s Start a Conversation</h4>
          <p>
            Have a question or an idea for a gift? Talk with Sister Marianne Brock, the ELCA Foundation gift planner for
            the Virginia Synod.
          </p>
          <p style={{ overflowWrap: 'anywhere' }}>
            <a href="tel:+17175749066">717-574-9066</a>
            {' · '}
            <a href="mailto:Marianne.Brock@elca.org">Marianne.Brock@elca.org</a>
          </p>
          <div style={{
            display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', paddingBottom: '12px',
          }}
          >
            {foundationLink('contact-us', 'Find a regional gift planner')}
            <Button variant="contained" size="large" href={foundation}>Visit the ELCA Foundation</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlannedGivingContent;
