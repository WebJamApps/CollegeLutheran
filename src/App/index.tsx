import {
  Routes, Route, Navigate, useLocation,
} from 'react-router-dom';
import { useContext, useEffect, useState } from 'react';
import { AuthContext, Iauth } from 'src/providers/Auth.provider';
import { ContentContext } from 'src/providers/Content.provider';
import { stewardshipEnabled, eventEnabled } from 'src/providers/utils';
import DefaultMusic from '../containers/Music';
import { Beliefs } from '../containers/Beliefs';
import { Giving } from '../containers/Giving';
import { Staff } from '../containers/Staff';
import DefaultYouth from '../containers/Youth';
import { AdminDashboard } from '../containers/AdminDashboard';
import { News } from '../containers/News';
import { Family } from '../containers/Family';
import Calendar from '../containers/Calendar';
import { AppTemplate } from './AppTemplate';
import DefaultHome from '../containers/Homepage';
import DefaultLiveStream from '../containers/LiveStream';
import { Stewardship } from '../containers/Stewardship';
import { History } from '../containers/History';
import { PlannedGiving } from '../containers/PlannedGiving';
import { Event } from '../containers/Event';
import { Volunteering } from '../containers/Volunteering';
import offeringRoutes from './offeringRoutes.json';
// import HabitatProject from '../containers/HabitatProject';

export function checkIsAdmin(auth: Iauth, setIsAdmin: (arg0: boolean) => void) {
  let isAdmin = false;
  if (auth && auth.isAuthenticated && process.env.userRoles) {
    const { user: { userType } } = auth;
    const rolesJSON = JSON.parse(process.env.userRoles);
    const { roles } = rolesJSON;
    if (userType && roles.includes(userType)) isAdmin = true;
  }
  setIsAdmin(isAdmin);
  return isAdmin;
}

// Printed church materials still carry the old giving addresses. Send them to
// the Offering page, keeping the query and fragment, and replace the history
// entry so Back skips the old address. (CollegeLutheran#871)
export function OfferingRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: offeringRoutes.destination, search, hash }} replace />;
}

export function showAdminDashboard(isAdmin: boolean) {
  if (isAdmin) return <Route path="/admin" element={<AdminDashboard />} />;
  return null;
}

export function App() {
  const { auth } = useContext(AuthContext);
  const { content, eventLoading } = useContext(ContentContext);
  const [isAdmin, setIsAdmin] = useState(false);
  // Track the real viewport width (and keep it current on resize/rotate) so the
  // homepage can pick its narrow vs wide feed instead of always rendering wide.
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  useEffect(() => { checkIsAdmin(auth, setIsAdmin); }, [auth]);
  // Stewardship is seasonal: block the route (direct URL too) unless an admin
  // has enabled it; default off → redirect home. (CollegeLutheran#707)
  // Until page content has loaded, stewardshipPage is undefined: hold the route
  // so a direct visit or reload of /stewardship does not redirect home early.
  let stewardshipElement = <Navigate to="/" replace />;
  if (!content.stewardshipPage) {
    stewardshipElement = <div className="page-content" style={{ minHeight: '80vh' }} />;
  } else if (stewardshipEnabled(content)) {
    stewardshipElement = <Stewardship />;
  }
  // The event page is active only while an admin switch is on and its name is
  // non-empty; off/missing/empty name → redirect home. While the event is
  // loading, retain /event so direct visits and page reloads do not prematurely
  // redirect home. (CollegeLutheran#824, CollegeLutheran#835)
  const eventOn = eventEnabled(content);
  let eventElement = <Navigate to="/" replace />;
  if (eventLoading) {
    eventElement = <div className="page-content" style={{ minHeight: '80vh' }} />;
  } else if (eventOn) {
    eventElement = <Event />;
  }
  return (
    <div id="App" className="App">
      <AppTemplate>
        <Routes>
          <Route path="/" element={<DefaultHome width={width} />} />
          <Route path="/music" element={<DefaultMusic />} />
          <Route path="/belief" element={<Beliefs />} />
          <Route path="/history" element={<History />} />
          <Route path="/family" element={<Family />} />
          <Route path={offeringRoutes.destination} element={<Giving />} />
          {offeringRoutes.oldAddresses.map((oldAddress) => (
            <Route key={oldAddress} path={oldAddress} element={<OfferingRedirect />} />
          ))}
          <Route path="/planned-giving" element={<PlannedGiving />} />
          <Route path="/staff" element={<Staff />} />
          {showAdminDashboard(isAdmin)}
          <Route path="/youth" element={<DefaultYouth />} />
          <Route path="/news" element={<News />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/livestream" element={<DefaultLiveStream />} />
          <Route path="/stewardship" element={stewardshipElement} />
          <Route path="/volunteering" element={<Volunteering />} />
          <Route path="/event" element={eventElement} />
          {/* <Route path="/habitatproject" element={<HabitatProject />} /> */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppTemplate>
    </div>
  );
}
