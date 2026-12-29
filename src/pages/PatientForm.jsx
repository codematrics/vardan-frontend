import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, today } from '../api.js';
import { Button, Check, Field, Head, useApp, useLoad, Waiting } from '../ui.jsx';

const OTHER = '\u0000other';
export default function PatientForm() {
  const { id } = useParams();
  const go = useNavigate();
  const { say, fail } = useApp();
  const { data: settings, error } = useLoad('/settings');
  const [f, setF] = useState(id ? null : { name: '', age: '', sex: '', mobile: '', reg_date: today(), referred_by: '', address: '', consent: false });
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (id) api(`/patients/${id}`).then(({ patient }) => setF({ ...patient, consent: true }), fail); }, [id]);
  if (!f || !settings) return <Waiting error={error} />;
  const doctors = settings.lines.doctor;
  const other = typing || (f.referred_by && !doctors.includes(f.referred_by));
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api(id ? `/patients/${id}` : '/patients', { method: id ? 'PUT' : 'POST', body: f });
      say(id ? 'Patient saved' : `Registered as No. ${r.no}`);
      go(`/patients/${r.id}`, { replace: true });
    } catch (err) { fail(err); setBusy(false); }
  };
  return <form onSubmit={save}>
    <Head title={id ? `Edit patient: ${f.name}` : 'New patient'} />
    <section className="card form">
      <Field label="Name *" className="s6"><input autoFocus required maxLength="160" {...bind('name')} /></Field>
      <Field label="Age (years) *" className="s3"><input type="number" required min="0" max="120" {...bind('age')} /></Field>
      <Field label="Sex *" className="s3"><select required {...bind('sex')}><option value="">Choose</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
      <Field label="Mobile" className="s3"><input type="tel" maxLength="20" pattern="[+0-9 \-]*" {...bind('mobile')} /></Field>
      <Field label="Registration date *" className="s3"><input type="date" required {...bind('reg_date')} /></Field>
      <Field label="Referred by" className="s3" hint="The list is kept in Settings, Saved lines.">
        <select value={other ? OTHER : f.referred_by} onChange={(e) => { setTyping(e.target.value === OTHER); setF({ ...f, referred_by: e.target.value === OTHER ? '' : e.target.value }); }}>
          <option value="">Not referred</option>{doctors.map((d) => <option key={d}>{d}</option>)}<option value={OTHER}>Another doctor (type the name)</option>
        </select></Field>
      {other ? <Field label="Doctor's name" className="s3"><input autoFocus={typing} maxLength="160" {...bind('referred_by')} /></Field> : <i className="s3" />}
      <Field label="Address" className="s12"><input maxLength="400" {...bind('address')} /></Field>
      {!id && <div className="s12"><Check required label="Patient consents to storage of their test data *" hint="Required under India's DPDP Act 2023. For a child, a parent or guardian gives consent." checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /></div>}
    </section>
    <div className="actions end"><Button onClick={() => go(-1)}>Cancel</Button><button className="btn primary" disabled={busy}>Save patient</button></div>
  </form>;
}
