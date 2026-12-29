import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, showDate } from '../api.js';
import { Button, Head, Pager, Table, Waiting } from '../ui.jsx';

export function PatientTable({ rows, empty, next = '' }) {
  const go = useNavigate();
  const open = (p) => go(`/patients/${p.id}${next}`);
  return <Table rows={rows} empty={empty} onRow={open} columns={[
    ['No.', (p) => p.no], ['Name', (p) => <button type="button" className="name" onClick={(e) => { e.stopPropagation(); open(p); }}>{p.name}</button>],
    ['Age / Sex', (p) => `${p.age} / ${p.sex}`], ['Mobile', (p) => p.mobile || '—'], ['Referred by', (p) => p.referred_by || '—'], ['Registered', (p) => showDate(p.reg_date)],
  ]} />;
}

// Shows its children until something is typed (or the full list when always is set).
export function PatientSearch({ children, always, next }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [found, setFound] = useState(null); // { rows, total }
  const [error, setError] = useState('');
  const active = always || q.trim();
  useEffect(() => {
    if (!active) return undefined;
    let live = true;
    const t = setTimeout(() => api(`/patients?q=${encodeURIComponent(q)}&page=${page}`).then((r) => { if (live) { setFound(r); setError(''); } }, (e) => live && setError(e.message)), q ? 200 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q, page, active]);
  return <>
    <input className="search" type="search" autoFocus aria-label="Search patients" placeholder="Search by name, mobile or patient number" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
    {!active ? children : !found || error ? <Waiting error={error} /> : <>
      <PatientTable rows={found.rows} next={next} empty={q ? 'No patient matches.' : 'No patients yet.'} />
      <Pager page={page} total={found.total} onPage={setPage} />
    </>}
  </>;
}

export default function Patients() {
  const go = useNavigate();
  const wanted = useSearchParams()[0].get('for');
  const next = { bill: '/bill', test: '/test' }[wanted] ?? '';
  return <>
    <Head title={next ? `New ${wanted}: choose the patient` : 'Patients'}><Button kind="primary" onClick={() => go('/patients/new')}>New patient</Button></Head>
    <PatientSearch always next={next} />
  </>;
}
