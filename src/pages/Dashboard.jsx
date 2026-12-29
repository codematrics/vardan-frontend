import { useNavigate } from 'react-router-dom';
import { money } from '../../shared/billing.js';
import { showDate } from '../api.js';
import { Button, Head, useApp, useLoad, Waiting } from '../ui.jsx';
import { PatientSearch, PatientTable } from './Patients.jsx';

export default function Dashboard() {
  const go = useNavigate();
  const { canTest } = useApp();
  const { data, error } = useLoad('/dashboard');
  return <>
    <Head title="Dashboard">
      <Button onClick={() => go('/patients?for=bill')}>New bill</Button>
      {canTest && <Button onClick={() => go('/patients?for=test')}>New test</Button>}
      <Button kind="primary" onClick={() => go('/patients/new')}>New patient</Button>
    </Head>
    {!data ? <Waiting error={error} /> : <>
      <div className="tiles">
        <div className="card"><span>Tests today</span><b>{data.tests}</b></div>
        <div className="card"><span>Collected today</span><b>₹{money(data.collected)}</b></div>
        <div className="card"><span>Date</span><b>{showDate(data.date)}</b></div>
      </div>
      <PatientSearch>
        <h2>Recent patients</h2>
        <PatientTable rows={data.recent} empty="No patients yet. Register the first one with New patient." />
      </PatientSearch>
    </>}
  </>;
}
