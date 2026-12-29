import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DB_MAX, DB_MIN, earSummary, FREQS, SERIES } from '../../shared/audiology.js';
import { api, today } from '../api.js';
import { Audiogram, Symbol } from '../Audiogram.jsx';
import { Documents, emptyTest, Evaluation, Interpretation, Recommendations, TuningFork } from '../TestFields.jsx';
import { Button, Confirm, Field, Head, SaveStatus, useApp, useAutosave, useLoad, Waiting } from '../ui.jsx';

const TOOLS = [['RAC'], ['RAC', true], ['RBC'], ['RBC', true], ['LAC'], ['LAC', true], ['LBC'], ['LBC', true]];
const Icon = (p) => <svg viewBox="-11 -8 22 19" width="22" height="19"><Symbol {...p} /></svg>;

function Summary({ thresholds, ear }) {
  const s = earSummary(thresholds, ear);
  return (
    <div className="summary-ear">
      {[['AC PTA', s.ac, s.acNr], ['BC PTA', s.bc, s.bcNr], ['HF average', s.hf, s.hfNr], ['Air-bone gap', s.abg]].map(([k, v, nr]) => <div key={k}><span>{k}</span><b>{v == null ? '—' : `${nr ? '≥' : ''}${v}`}</b></div>)}
      <p>{s.text ?? 'Averages need 500, 1000 and 2000 Hz.'}</p>
    </div>
  );
}

function Thresholds({ value, put }) {
  const grid = useRef();
  // Text that is not a valid value yet (such as "-") stays in the box but is not plotted.
  const [draft, setDraft] = useState({});
  const move = (e, key) => {
    const boxes = [...grid.current.querySelectorAll('input')];
    boxes[boxes.indexOf(e.currentTarget) + key]?.focus();
  };
  return (
    <section className="card">
      <div className="card-head"><h2>Thresholds (dB HL)</h2><small>Tab or Enter moves to the next box. Press M for masked, N for no response.</small></div>
      <div className="table-wrap"><table className="thresholds" ref={grid}>
        <thead><tr><th />{FREQS.map((f) => <th key={f}>{f}</th>)}</tr></thead>
        <tbody>{SERIES.map((s) => <tr key={s}>
          <th className={s[0] === 'R' ? 'right-ear' : 'left-ear'}>{s[0]}-{s.slice(1)}</th>
          {FREQS.map((f) => {
            const id = `${s}${f}`;
            const p = value[s][f];
            const flip = (k) => p && put(s, f, { ...p, [k]: !p[k] });
            const type = (t) => {
              const ok = /^-?\d{1,3}$/.test(t) && +t >= DB_MIN && +t <= DB_MAX;
              setDraft((d) => ({ ...d, [id]: ok || !t ? undefined : t }));
              put(s, f, ok ? { m: false, nr: false, ...p, v: +t } : null);
            };
            return <td key={f}>
              <input inputMode="numeric" maxLength="4" aria-label={`${s} ${f} Hz`} aria-invalid={draft[id] !== undefined} value={draft[id] ?? p?.v ?? ''}
                onChange={(e) => type(e.target.value.replace(/[^\d-]/g, ''))}
                onKeyDown={(e) => {
                  const k = e.key.toLowerCase();
                  if (k === 'm') flip('m'); else if (k === 'n') flip('nr');
                  else if (k === 'enter') { e.preventDefault(); move(e, 1); }
                }} />
              <span>{[['m', 'M', 'masked'], ['nr', 'NR', 'no response']].map(([k, label, full]) => <button key={k} type="button" tabIndex="-1" aria-label={`${s} ${f} Hz ${full}`} aria-pressed={!!p?.[k]} disabled={!p} onClick={() => flip(k)}>{label}</button>)}</span>
            </td>;
          })}
        </tr>)}</tbody>
      </table></div>
      {Object.values(draft).some((d) => d !== undefined) && <div className="error" role="alert">A value must be a whole number from {DB_MIN} to {DB_MAX}. Values outlined in red are not saved.</div>}
    </section>
  );
}

export default function TestPage() {
  const { id, patientId } = useParams();
  const go = useNavigate();
  const { say, fail, canTest } = useApp();
  const { data: settings, error } = useLoad('/settings');
  const [patient, setPatient] = useState(null);
  const [test, setTest] = useState(null);
  const [saved, setSaved] = useState(null); // { id, no } once the test has a number
  const [tool, setTool] = useState(0);
  const [nr, setNr] = useState(false);
  const [asking, setAsking] = useState(false);
  const savedRef = useRef(null);
  const latest = useRef(null);

  useEffect(() => {
    const load = id
      ? api(`/tests/${id}`).then((r) => { savedRef.current = r.test; setSaved(r.test); latest.current = r.test; setTest(r.test); setPatient(r.patient); })
      : api(`/patients/${patientId}`).then((r) => { latest.current = emptyTest(r.patient, today()); setTest(latest.current); setPatient(r.patient); });
    load.catch(fail);
  }, [id, patientId]);

  const auto = useAutosave(async (value) => {
    if (savedRef.current) return api(`/tests/${savedRef.current.id}`, { method: 'PUT', body: value });
    const r = await api('/tests', { body: value });
    savedRef.current = r;
    setSaved(r);
    // Changes the address without reloading the screen, so typing is not interrupted.
    if (window.location.pathname === `/patients/${patientId}/test`) window.history.replaceState(window.history.state, '', `/tests/${r.id}`);
    return r;
  });
  const set = (change) => {
    latest.current = { ...latest.current, ...(typeof change === 'function' ? change(latest.current) : change) };
    setTest(latest.current);
    auto.change(latest.current);
  };
  const put = (series, f, point) => set((t) => {
    const row = { ...t.thresholds[series] };
    if (point) row[f] = point; else delete row[f];
    return { thresholds: { ...t.thresholds, [series]: row } };
  });

  if (!canTest) return <Waiting error="Your account is not allowed to edit tests." />;
  if (!test || !settings) return <Waiting error={error} />;
  const [toolSeries, masked = false] = TOOLS[tool];
  const plot = (ear) => (f, v) => {
    const series = ear + toolSeries.slice(1); // the clicked chart decides the ear
    const old = test.thresholds[series][f];
    put(series, f, old && old.v === v && old.m === masked && old.nr === nr ? null : { v, m: masked, nr });
  };
  const save = async (then) => {
    try {
      if (!savedRef.current) auto.change(latest.current);
      await auto.flush();
      then ? then(savedRef.current.id) : say(`Test ${savedRef.current.no} saved`);
    } catch (e) { fail(e); }
  };
  return <>
    <Head title={`${saved ? `Test ${saved.no}` : 'New test'}: ${patient.name}`} sub={`Patient No. ${patient.no}, ${patient.sex}${patient.referred_by ? `, referred by ${patient.referred_by}` : ''}`}>
      <Button onClick={() => go(`/patients/${patient.id}`)}>Patient page</Button>
    </Head>
    <section className="card case">
      <Field label="Test date"><input type="date" required value={test.test_date} onChange={(e) => e.target.value && set({ test_date: e.target.value })} /></Field>
      <Field label="Age at test"><input type="number" min="0" max="120" value={test.age} onChange={(e) => set({ age: e.target.value })} /></Field>
      <Field label="Chief complaint"><input maxLength="2000" value={test.complaint} onChange={(e) => set({ complaint: e.target.value })} /></Field>
      <Field label="Reliability"><select value={test.reliability} onChange={(e) => set({ reliability: e.target.value })}><option value="">None</option><option>Good</option><option>Fair</option><option>Poor</option></select></Field>
      <Field label="Test notes"><input maxLength="2000" placeholder="e.g. warble tone used" value={test.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </section>
    <section className="card">
      <div className="tools" role="group" aria-label="Plotting tool">
        {TOOLS.map(([s, m], i) => <button key={i} type="button" aria-pressed={tool === i} className={s[0] === 'R' ? 'right-ear' : 'left-ear'} onClick={() => setTool(i)}><Icon series={s} masked={m} /><span>{s[0] === 'R' ? 'Right' : 'Left'} {s.slice(1)}{m && <small>masked</small>}</span></button>)}
        <button type="button" aria-pressed={nr} onClick={() => setNr(!nr)}><Icon series="RAC" nr /><span>No response</span></button>
      </div>
      <div className="two charts-live">
        {['R', 'L'].map((ear) => <div key={ear}><h3 className={ear === 'R' ? 'right-ear' : 'left-ear'}>{ear === 'R' ? 'Right' : 'Left'} ear</h3><Audiogram ear={ear} thresholds={test.thresholds} onPlot={plot(ear)} /><Summary thresholds={test.thresholds} ear={ear} /></div>)}
      </div>
    </section>
    <Thresholds value={test.thresholds} put={put} />
    <div className="two"><Evaluation test={test} set={set} /><TuningFork test={test} set={set} /></div>
    <div className="two"><Interpretation test={test} set={set} /><Recommendations test={test} set={set} lines={settings.lines.recommendation} /></div>
    <Documents test={test} set={set} lines={settings.lines.document} />
    <footer className="bar">
      {saved ? <Button kind="danger" onClick={() => setAsking(true)}>Delete test</Button> : <i />}
      <div className="actions"><SaveStatus status={auto.status} /><Button onClick={() => save()}>Save</Button><Button kind="primary" onClick={() => save((n) => go(`/tests/${n}/report`))}>Generate report</Button></div>
    </footer>
    {asking && <Confirm title={`Delete test ${saved.no}?`} action="Delete test" onClose={() => setAsking(false)}
      onYes={async () => { try { auto.cancel(); await api(`/tests/${saved.id}`, { method: 'DELETE' }); say('Test deleted'); go(`/patients/${patient.id}`, { replace: true }); } catch (e) { setAsking(false); fail(e); } }}>
      <p>The audiogram and report are removed. Bills for this test are kept.</p>
    </Confirm>}
  </>;
}
