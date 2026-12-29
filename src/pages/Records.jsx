import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { money } from '../../shared/billing.js';
import { download, showDate, today } from '../api.js';
import { Button, Check, Field, Head, PagedTable, Tabs, useApp, useLoad, Waiting } from '../ui.jsx';

const TABS = [['collection', 'Collection'], ['patients', 'Patient list'], ['bills', 'Bills'], ['warranty', 'Hearing aid warranty']];

export default function Records() {
  const go = useNavigate();
  const { say, fail } = useApp();
  const [tab, setTab] = useState('collection');
  const [period, setPeriod] = useState('day');
  const [day, setDay] = useState(today());
  const [f, setF] = useState({ q: '', from: '', to: '', due: false });
  let range = { q: f.q, from: f.from, to: f.to };
  if (tab === 'collection' && period === 'day') range = { from: day, to: day };
  if (tab === 'collection' && period === 'month') range = { from: `${day.slice(0, 7)}-01`, to: `${day.slice(0, 7)}-${new Date(+day.slice(0, 4), +day.slice(5, 7), 0).getDate()}` };
  if (tab === 'collection' && period === 'range') range = { from: f.from, to: f.to };
  if (tab === 'bills' && f.due) range.due = '1';
  const search = new URLSearchParams(Object.entries(range).filter(([, v]) => v)).toString();
  const save = (path) => download(path).then((n) => say(`Saved ${n}`), fail);
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const dates = <><Field label="From"><input type="date" {...bind('from')} /></Field><Field label="To"><input type="date" {...bind('to')} /></Field></>;
  return <>
    <Head title="Records">
      <Button onClick={() => save('/excel/all')}>All records (Excel)</Button><Button onClick={() => save(`/excel/${tab}?${search}`)}>Save this list as Excel</Button>
      <Button onClick={() => window.print()}>Print / PDF</Button>
    </Head>
    <Tabs tabs={TABS} value={tab} onChange={setTab} />
    <div className="filters">
      {tab === 'collection' ? <>
        <Field label="Period"><select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="day">One day</option><option value="month">One month</option><option value="range">From and to</option></select></Field>
        {period === 'range' ? dates : <Field label={period === 'day' ? 'Date' : 'Any date in the month'}><input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></Field>}
      </> : <><Field label="Search"><input {...bind('q')} /></Field>{dates}</>}
      {tab === 'bills' && <Check label="Only with a balance" checked={f.due} onChange={(e) => setF({ ...f, due: e.target.checked })} />}
    </div>
    <List key={tab} tab={tab} search={search} go={go} />
  </>;
}

function List({ tab, search, go }) {
  const { data, error } = useLoad(`/records/${tab}?${search}`);
  if (!data) return <Waiting error={error} />;
  const name = ['Patient', (r) => <b className="name">{r.name}</b>];
  const cash = (k) => (r) => `₹${money(r[k])}`;
  const sum = (rows, k) => rows.reduce((a, r) => a + Math.round(r[k] * 100), 0) / 100;
  if (tab === 'collection') return <>
    <div className="tiles four">{['Cash', 'UPI', 'Card', 'Total'].map((m) => <div className="card" key={m}><span>{m}</span><b>₹{money(sum(data.filter((r) => m === 'Total' || r.mode === m), 'amount'))}</b></div>)}</div>
    <h2>Payments</h2>
    <PagedTable rows={data} empty="No payments in this period." onRow={(r) => go(`/bills/${r.bill_id}`)} columns={[['Date', (r) => showDate(r.pay_date)], ['Bill No.', (r) => r.bill_no], name, ['Mode', (r) => r.mode], ['Amount', cash('amount'), 'right']]} />
  </>;
  if (tab === 'patients') return <><p className="muted">{data.length} patient(s)</p><PagedTable rows={data} empty="No patient matches." onRow={(r) => go(`/patients/${r.id}`)} columns={[['No.', (r) => r.no], ['Name', name[1]], ['Age / Sex', (r) => `${r.age} / ${r.sex}`], ['Mobile', (r) => r.mobile || '—'], ['Referred by', (r) => r.referred_by || '—'], ['Registered', (r) => showDate(r.reg_date)]]} /></>;
  if (tab === 'bills') return <><p className="muted">{data.length} bill(s), total ₹{money(sum(data, 'total'))}, balance ₹{money(sum(data, 'balance'))}</p><PagedTable rows={data} empty="No bill matches." onRow={(r) => go(`/bills/${r.id}`)} columns={[['No.', (r) => r.no], ['Date', (r) => showDate(r.bill_date)], name, ['Items', (r) => r.items], ['Total', cash('total'), 'right'], ['Balance', (r) => <span className={r.balance > 0 ? 'due' : ''}>₹{money(r.balance)}</span>, 'right']]} /></>;
  const state = (d) => { if (!d) return 'No date'; const left = Math.round((Date.parse(d) - Date.parse(today())) / 864e5); return left < 0 ? 'Expired' : left <= 60 ? `${left} day(s) left` : 'In warranty'; };
  return <PagedTable rows={data} empty="No hearing aids sold yet." onRow={(r) => go(`/bills/${r.bill_id}/edit`)} columns={[name, ['Mobile', (r) => r.mobile || '—'], ['Hearing aid', (r) => [r.brand, r.model].filter(Boolean).join(' ') || r.item], ['Serial No.', (r) => r.serial_no || '—'], ['Sold', (r) => showDate(r.bill_date)], ['Warranty till', (r) => showDate(r.warranty_till)], ['', (r) => state(r.warranty_till), 'right']]} />;
}
