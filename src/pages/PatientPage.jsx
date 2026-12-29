import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { money } from '../../shared/billing.js';
import { api, download, showDate } from '../api.js';
import { Button, Confirm, Head, Table, useApp, useLoad, Waiting } from '../ui.jsx';

export default function PatientPage() {
  const { id } = useParams();
  const go = useNavigate();
  const { say, fail, canTest, isAdmin, hosted } = useApp();
  const { data, error } = useLoad(`/patients/${id}`);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!data) return <Waiting error={error} />;
  const p = data.patient;
  const small = (label, to) => <Button kind="small" onClick={() => go(to)}>{label}</Button>;
  const exportAll = () => { if (hosted) { window.open(`/print/patient/${id}?print`); return; } setBusy(true); download(`/pdf/patient/${id}`).then((n) => say(`Saved ${n}`), fail).finally(() => setBusy(false)); };
  return <>
    <Head title={p.name} sub={`No. ${p.no}, ${p.age} years, ${p.sex}`}>
      <Button onClick={() => go('edit')}>Edit</Button><Button onClick={() => go('bill')}>New bill</Button>
      {canTest && <Button kind="primary" onClick={() => go('test')}>New test</Button>}
    </Head>
    <dl className="card facts">{[['Mobile', p.mobile], ['Referred by', p.referred_by], ['Registered', showDate(p.reg_date)], ['Consent recorded', showDate(p.consent_date)], ['Address', p.address]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}</dl>
    <h2>Tests</h2>
    <Table rows={data.tests} empty="No tests yet." columns={[['No.', (t) => t.no], ['Date', (t) => showDate(t.test_date)], ['Result', (t) => t.result || '—'],
      ['', (t) => <>{canTest && small('Open', `/tests/${t.id}`)} {small('Report', `/tests/${t.id}/report`)} {small('Bill', `bill?test=${t.id}`)}</>, 'right']]} />
    <h2>Bills</h2>
    <Table rows={data.bills} empty="No bills yet." columns={[['No.', (b) => b.no], ['Date', (b) => showDate(b.bill_date)], ['Items', (b) => b.items], ['Total', (b) => `₹${money(b.total)}`, 'right'], ['Balance', (b) => <span className={b.balance > 0 ? 'due' : ''}>₹{money(b.balance)}</span>, 'right'],
      ['', (b) => <>{small('Open', `/bills/${b.id}/edit`)} {small('Print', `/bills/${b.id}`)}</>, 'right']]} />
    <h2>Patient data</h2>
    <div className="actions"><Button disabled={busy} onClick={exportAll}>{busy ? 'Making the PDF…' : 'Export all records (PDF)'}</Button>{isAdmin && <Button kind="danger" onClick={() => setAsking(true)}>Delete patient</Button>}</div>
    {asking && <Confirm title={`Delete ${p.name}?`} action="Delete patient" onClose={() => setAsking(false)}
      onYes={() => api(`/patients/${id}`, { method: 'DELETE' }).then(() => { say('Patient deleted'); go('/patients', { replace: true }); }, (e) => { setAsking(false); fail(e); })}>
      <p>This removes the patient with {data.tests.length} test(s) and {data.bills.length} bill(s), and their payments leave the collection totals. Older daily backups still hold the data until they expire.</p>
    </Confirm>}
  </>;
}
