import { useState } from 'react';
import { suggestInterpretation, earSummary } from '../shared/audiology.js';
import { Button, Check, Field } from './ui.jsx';

const sides = [['R', 'Right'], ['L', 'Left']];
const Sides = () => <><i /><b className="right-ear">Right</b><b className="left-ear">Left</b></>;

export const emptyTest = (patient, date) => ({
  patient_id: patient.id, test_date: date, age: patient.age, complaint: '', reliability: '', notes: '',
  thresholds: { RAC: {}, RBC: {}, LAC: {}, LBC: {} },
  evaluation: Object.fromEntries(['pta', 'srt', 'sds', 'ucl', 'mcl'].map((k) => [k, { R: '', L: '' }])),
  tuning: { rinne: { R: '', L: '' }, weber: '', otoscopy: { R: '', L: '' }, tymp: { R: '', L: '' } },
  interpretation: '', recommendations: '', documents: [],
});

// The typed PTA wins; otherwise it comes from the audiogram.
export const ptaOf = (test, ear) => {
  if (test.evaluation.pta[ear] !== '') return test.evaluation.pta[ear];
  const s = earSummary(test.thresholds, ear);
  return s.ac == null ? '' : `${s.acNr ? '≥' : ''}${s.ac}`;
};

export function Evaluation({ test, set }) {
  const put = (k, ear, v) => set({ evaluation: { ...test.evaluation, [k]: { ...test.evaluation[k], [ear]: v } } });
  return (
    <section className="card">
      <h2>Hearing evaluation test</h2>
      <div className="grid-ears">
        <Sides />
        {[['pta', 'Average PTA (dB)'], ['srt', 'SRT (dB)'], ['sds', 'SOS / SDS (%)'], ['ucl', 'UCL (dB)'], ['mcl', 'MCL (dB)']].map(([k, label]) => [
          <span key={k}>{label}</span>,
          ...sides.map(([ear, side]) => (
            <input key={k + ear} aria-label={`${label} ${side}`} maxLength="20" value={k === 'pta' ? ptaOf(test, ear) : test.evaluation[k][ear]} onChange={(e) => put(k, ear, e.target.value)} />
          )),
        ])}
      </div>
      <small>Average PTA comes from the audiogram. Type over it to change it; clear it to go back.</small>
    </section>
  );
}

export function TuningFork({ test, set }) {
  const t = test.tuning;
  const put = (change) => set({ tuning: { ...t, ...change } });
  const select = (label, value, options, onChange) => (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Not done</option>{options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
  return (
    <section className="card">
      <h2>Tuning fork, otoscopy and tympanometry</h2>
      <div className="grid-ears">
        <Sides />
        <span>Rinne</span>
        {sides.map(([e, s]) => <div key={e}>{select(`Rinne ${s}`, t.rinne[e], ['+ve', '-ve'], (v) => put({ rinne: { ...t.rinne, [e]: v } }))}</div>)}
        <span>Weber</span><div className="wide">{select('Weber', t.weber, ['Central', 'Right', 'Left'], (v) => put({ weber: v }))}</div>
        <span>Otoscopy</span>
        {sides.map(([e, s]) => <input key={e} aria-label={`Otoscopy ${s}`} maxLength="200" value={t.otoscopy[e]} onChange={(ev) => put({ otoscopy: { ...t.otoscopy, [e]: ev.target.value } })} />)}
        <span>Tympanometry</span>
        {sides.map(([e, s]) => <div key={e}>{select(`Tympanometry ${s}`, t.tymp[e], ['Type A', 'Type As', 'Type Ad', 'Type B', 'Type C'], (v) => put({ tymp: { ...t.tymp, [e]: v } }))}</div>)}
      </div>
    </section>
  );
}

export function Interpretation({ test, set }) {
  const draft = suggestInterpretation(test.thresholds);
  return (
    <section className="card">
      <div className="card-head"><h2>Audiological interpretation</h2>
        <Button kind="small" disabled={!draft} title={draft ? '' : 'Averages need 500, 1000 and 2000 Hz.'} onClick={() => set({ interpretation: draft })}>Suggest interpretation</Button>
      </div>
      <textarea aria-label="Audiological interpretation" rows="5" maxLength="4000" value={test.interpretation} onChange={(e) => set({ interpretation: e.target.value })} />
      <small>A suggestion is only a draft. Check and edit it before printing.</small>
    </section>
  );
}

export function Recommendations({ test, set, lines }) {
  return (
    <section className="card">
      <div className="card-head"><h2>Recommendations</h2>
        <select aria-label="Add a saved line" value="" onChange={(e) => set({ recommendations: [test.recommendations.trimEnd(), e.target.value].filter(Boolean).join('\n') })}>
          <option value="">Add a saved line</option>{lines.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      <textarea aria-label="Recommendations" rows="5" maxLength="4000" value={test.recommendations} onChange={(e) => set({ recommendations: e.target.value })} />
    </section>
  );
}

export function Documents({ test, set, lines }) {
  const [extra, setExtra] = useState('');
  const all = [...new Set([...lines, ...test.documents])];
  const add = () => {
    const d = extra.trim();
    if (d && !test.documents.includes(d)) set({ documents: [...test.documents, d] });
    setExtra('');
  };
  return (
    <section className="card">
      <h2>Documents enclosed</h2>
      <div className="two">
        {all.map((d) => <Check key={d} label={d} checked={test.documents.includes(d)} onChange={(e) => set({ documents: e.target.checked ? [...test.documents, d] : test.documents.filter((x) => x !== d) })} />)}
      </div>
      <div className="row">
        <input aria-label="Another document" placeholder="Another document" maxLength="255" value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <Button onClick={add}>Add</Button>
      </div>
      <small>Ticked documents print on the report in the order you tick them. The usual list is in Settings, Saved lines.</small>
    </section>
  );
}

export const Complaint = ({ test, set }) => (
  <section className="card">
    <h2>Chief complaint and notes</h2>
    <div className="two">
      <Field label="Chief complaint"><textarea rows="2" maxLength="2000" value={test.complaint} onChange={(e) => set({ complaint: e.target.value })} /></Field>
      <Field label="Test notes"><textarea rows="2" maxLength="2000" value={test.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </div>
  </section>
);
