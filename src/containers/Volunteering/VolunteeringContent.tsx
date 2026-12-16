import { ReactNode } from 'react';
import { Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { officeContact, officeMailto } from 'src/lib/officeContact';

const waysToServe: { key: string, term: ReactNode, text: string }[] = [
  { key: 'worship', term: 'Worship & Hospitality', text: 'Ushering, greeting visitors and hosting coffee hour.' },
  { key: 'altar', term: 'Altar Care', text: 'Helping prepare the altar for worship.' },
  {
    key: 'music',
    term: <Link to="/music">Music Ministry</Link>,
    text: 'Singing in the choir, playing an instrument or joining the handbell ministry.',
  },
  {
    key: 'children',
    term: <><Link to="/family">Children</Link> &amp; <Link to="/youth">Youth</Link></>,
    text: 'Teaching Sunday School and helping with youth activities.',
  },
  { key: 'outreach', term: 'Community Outreach', text: 'Supporting hunger relief and serving our neighbors.' },
  { key: 'blood', term: 'Blood Drive', text: 'Donating blood or helping the church host a Red Cross blood drive.' },
  { key: 'quilting', term: 'Quilting', text: 'Making quilts together with the Quilters Group.' },
];

const VolunteeringContent = () => (
  <div className="page-content">
    <div className="container-fluid">
      <p style={{ fontSize: '4pt', margin: '0' }}>&nbsp;</p>
      <div className="material-content elevation3" style={{ maxWidth: '998px', margin: 'auto' }}>
        <h3 style={{ paddingTop: '12px', paddingBottom: '0px', marginBottom: '4px' }}>Giving Your Time and Talents</h3>
        <p>
          Each of us has gifts to share. Whether you enjoy music, welcoming visitors, teaching our children or serving
          our neighbors, there is a place for you at College Lutheran Church.
        </p>
        <h4>Ways to Serve</h4>
        <ul>
          {waysToServe.map(({ key, term, text }) => (
            <li key={key}>
              <strong>{term}</strong>
              {' — '}
              {text}
            </li>
          ))}
        </ul>
        <h4>Get Involved</h4>
        <p>
          We&apos;d love to hear how you would like to share your time and talents. Contact our church office to learn
          more about getting involved.
        </p>
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px', paddingBottom: '12px', overflowWrap: 'anywhere',
        }}
        >
          <Button variant="contained" size="large" href={officeMailto('Interested in Volunteering')}>
            Email the Church Office
          </Button>
          <a href={officeContact.phoneHref}>{officeContact.phone}</a>
        </div>
      </div>
    </div>
  </div>
);

export default VolunteeringContent;
