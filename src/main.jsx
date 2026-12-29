import { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { api } from './api.js';
import { AppContext, Waiting } from './ui.jsx';
import Bill from './pages/Bill.jsx';
import BillForm from './pages/BillForm.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import PatientForm from './pages/PatientForm.jsx';
import PatientPage from './pages/PatientPage.jsx';
import Patients from './pages/Patients.jsx';
import Print from './pages/Print.jsx';
import Records from './pages/Records.jsx';
import Report from './pages/Report.jsx';
import Settings from './pages/Settings.jsx';
import TestPage from './pages/TestPage.jsx';
import './styles.css';

function Layout() {
  return (
    <div className="app">
      <nav className="side">
        <div className="logo"><img src="/logo.png" alt="Vardan" /><b>AUDIOLOGY</b></div>
        {[['/', 'Dashboard'], ['/patients', 'Patients'], ['/records', 'Records'], ['/settings', 'Settings']].map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        <SignOut />
      </nav>
      <main><Outlet /></main>
    </div>
  );
}
function SignOut() {
  return <button type="button" className="signout" onClick={async () => { await api('/logout', { body: {} }).catch(() => {}); window.dispatchEvent(new Event('signed-out')); }}>Sign out</button>;
}
// A new record number means a fresh screen, never leftovers of the last one.
const Fresh = ({ page: Page }) => { const p = useParams(); const { search } = useLocation(); return <Page key={JSON.stringify(p) + search} />; };

function App() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const refresh = useCallback(() => api('/session').then(setSession, (e) => setError(e.message)), []);
  useEffect(() => {
    refresh();
    const out = () => setSession((s) => ({ ...s, user: null, needsSetup: false }));
    window.addEventListener('signed-out', out);
    return () => window.removeEventListener('signed-out', out);
  }, [refresh]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.bad ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const value = useMemo(() => ({
    ...session, refresh, say: (text) => setToast({ text }), fail: (e) => setToast({ text: e.message, bad: true }),
    canTest: ['admin', 'audiologist'].includes(session?.user?.role), isAdmin: session?.user?.role === 'admin',
  }), [session, refresh]);

  if (!session) return <Waiting error={error} />;
  return (
    <AppContext.Provider value={value}>
      {!session.user ? <Login /> : (
        <Routes>
          <Route path="/print/:kind/:id" element={<Print />} />
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="patients" element={<Patients />} />
            <Route path="patients/new" element={<PatientForm />} />
            <Route path="patients/:id" element={<Fresh page={PatientPage} />} />
            <Route path="patients/:id/edit" element={<Fresh page={PatientForm} />} />
            <Route path="patients/:patientId/test" element={<Fresh page={TestPage} />} />
            <Route path="patients/:patientId/bill" element={<Fresh page={BillForm} />} />
            <Route path="tests/:id" element={<Fresh page={TestPage} />} />
            <Route path="tests/:id/report" element={<Fresh page={Report} />} />
            <Route path="bills/:id" element={<Fresh page={Bill} />} />
            <Route path="bills/:id/edit" element={<Fresh page={BillForm} />} />
            <Route path="records" element={<Records />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
      {session.env && session.env !== 'production' && <div className="env no-print">{session.env}: test data only</div>}
      {toast && <div role="status" className={`toast ${toast.bad ? 'bad' : ''}`}>{toast.text}</div>}
    </AppContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
