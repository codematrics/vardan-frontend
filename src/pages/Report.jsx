import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, download } from '../api.js';
import { ReportSheet } from '../Sheets.jsx';
import { Complaint, Documents, Evaluation, Interpretation, Recommendations } from '../TestFields.jsx';
import { Button, Head, Paper, SaveStatus, useApp, useAutosave, useLoad, Waiting } from '../ui.jsx';

export default function Report() {
  const { id } = useParams();
  const go = useNavigate();
  const { clinic, say, fail, canTest } = useApp();
  const { data, error } = useLoad(`/tests/${id}`);
  const { data: settings } = useLoad('/settings');
  const [test, setTest] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const latest = useRef(null);
  useEffect(() => { if (data) { latest.current = data.test; setTest(data.test); } }, [data]);
  const auto = useAutosave((value) => api(`/tests/${id}`, { method: 'PUT', body: value }));
  if (!test || !settings) return <Waiting error={error} />;
  const { patient } = data;
  const set = (change) => { latest.current = { ...latest.current, ...change }; setTest(latest.current); auto.change(latest.current); };
  const after = (work) => async () => { setBusy(true); try { await auto.flush(); await work(); } catch (e) { fail(e); } setBusy(false); };
  const props = { test, set };
  return <>
    <Head title={`Report ${test.no}: ${patient.name}`}>
      <Button onClick={() => go(canTest ? `/tests/${id}` : `/patients/${patient.id}`)}>Back</Button>
      <SaveStatus status={auto.status} />
      {canTest && <Button aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close editing' : 'Edit report'}</Button>}
      <Button onClick={() => go(`/patients/${patient.id}/bill?test=${id}`)}>Create bill</Button>
      <Button disabled={busy} onClick={after(async () => say(`Saved ${await download(`/pdf/report/${id}`)}`))}>{busy ? 'Working…' : 'Save as PDF'}</Button>
      <Button kind="primary" disabled={busy} onClick={after(() => window.print())}>Print</Button>
    </Head>
    {editing && <div className="no-print">
      <p className="muted">Changes are saved to the test and shown on the report below as you type.</p>
      <Complaint {...props} />
      <div className="two"><Interpretation {...props} /><Recommendations {...props} lines={settings.lines.recommendation} /></div>
      <div className="two"><Evaluation {...props} /><Documents {...props} lines={settings.lines.document} /></div>
    </div>}
    <Paper><ReportSheet test={test} patient={patient} clinic={clinic} /></Paper>
  </>;
}
