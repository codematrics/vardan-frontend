import { useState } from 'react';
import { api, download, shrinkImage } from '../api.js';
import { Button, Check, Confirm, Field, Head, Tabs, useApp, useLoad, Waiting } from '../ui.jsx';

const TABS = [['clinic', 'Clinic and audiologist'], ['prices', 'Price list'], ['lines', 'Saved lines'], ['counters', 'Numbering'], ['backup', 'Backup'], ['users', 'Staff accounts'], ['account', 'My password']];

export default function Settings() {
  const { isAdmin, say, fail, refresh } = useApp();
  const [tab, setTab] = useState(isAdmin ? 'clinic' : 'account');
  const { data, error, reload } = useLoad('/settings');
  const save = (part) => async (value) => {
    try { await api(`/settings/${part}`, { method: 'PUT', body: value }); say('Settings saved'); reload(); if (part === 'clinic') refresh(); } catch (e) { fail(e); }
  };
  const Part = { clinic: Clinic, prices: Prices, lines: Lines, counters: Counters }[tab];
  return <>
    <Head title="Settings" />
    <Tabs tabs={isAdmin ? TABS : TABS.slice(-1)} value={tab} onChange={setTab} />
    {tab === 'backup' && <Backup />}{tab === 'users' && <Users />}{tab === 'account' && <Account />}
    {Part && (data ? <Part key={tab} start={data[tab]} save={save(tab)} /> : <Waiting error={error} />)}
  </>;
}
const SaveBar = () => <div className="actions end"><button className="btn primary">Save</button></div>;
const form = (save, value) => ({ onSubmit: (e) => { e.preventDefault(); save(value); } });

function Clinic({ start, save }) {
  const [c, setC] = useState(start);
  const { fail } = useApp();
  const input = (k, props) => <input value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} {...props} />;
  const picture = (k, label) => {
    const choose = (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (file.size > 15_000_000) { fail(new Error('The picture must be smaller than 15 MB.')); return; }
      shrinkImage(file).then((data) => setC((x) => ({ ...x, [k]: data })), fail);
    };
    return <div><h2>{label}</h2><div className="picture">{c[k] ? <img src={c[k]} alt={label} /> : 'None'}</div>
      <label className="btn small">Choose image<input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={choose} /></label> {c[k] && <Button kind="small" onClick={() => setC({ ...c, [k]: '' })}>Remove</Button>}</div>;
  };
  return <form {...form(save, c)}>
    <section className="card form">
      <Field label="Clinic name" className="s6">{input('name', { required: true })}</Field><Field label="Tagline" className="s3">{input('tagline')}</Field><Field label="Mobile" className="s3">{input('mobile')}</Field>
      <Field label="Address" className="s12">{input('address')}</Field><Field label="GSTIN (prints on bills when filled)" className="s6">{input('gstin', { maxLength: 15 })}</Field>
      <Field label="Bill printing" className="s3"><select value={c.billPrint} onChange={(e) => setC({ ...c, billPrint: e.target.value })}><option value="two">A4, two copies (patient and clinic)</option><option value="one">A4, patient copy only</option></select></Field>
    </section>
    <section className="card"><h2>Audiologist</h2><small>These print under the signature line on every report.</small><div className="form">
      <Field label="Name" className="s6">{input('audiologist')}</Field><Field label="Qualification" className="s3">{input('qualification')}</Field><Field label="CRR number (RCI)" className="s3">{input('crr')}</Field></div></section>
    <section className="card pictures">{picture('logo', 'Clinic logo')}{picture('signature', 'Audiologist signature')}</section>
    <section className="card"><Check label="The logo already shows the clinic name" hint="Prints the logo larger at the top of reports and bills, without typing the name and tagline again beside it." checked={c.logoHasName} onChange={(e) => setC({ ...c, logoHasName: e.target.checked })} /></section>
    <SaveBar />
  </form>;
}

function Prices({ start, save }) {
  const [rows, setRows] = useState(start);
  const put = (n, c) => setRows(rows.map((r, x) => (x === n ? { ...r, ...c } : r)));
  const box = (n, k, label, props) => <td><input aria-label={label} value={rows[n][k]} onChange={(e) => put(n, { [k]: e.target.value })} {...props} /></td>;
  return <form {...form(save, rows)}><section className="card"><small>Prices are before GST. Please confirm GST rates and HSN/SAC codes with your accountant.</small>
    <div className="table-wrap"><table className="items prices"><thead><tr><th>Service or item</th><th>HSN/SAC</th><th>Price (₹)</th><th>GST %</th><th>Hearing aid details</th><th /></tr></thead>
      <tbody>{rows.map((r, n) => <tr key={n}>{box(n, 'name', 'Service or item', { required: true, maxLength: 200 })}{box(n, 'hsn', 'HSN/SAC', { maxLength: 20 })}{box(n, 'price', 'Price', { type: 'number', min: 0, step: 0.01 })}{box(n, 'gst', 'GST %', { type: 'number', min: 0, max: 100, step: 'any' })}
        <td><Check label="Ask on bill" checked={!!r.ask_aid} onChange={(e) => put(n, { ask_aid: e.target.checked })} /></td><td className="right"><Button kind="small" onClick={() => setRows(rows.filter((_, x) => x !== n))}>Remove</Button></td></tr>)}</tbody></table></div>
    <Button kind="small" onClick={() => setRows([...rows, { name: '', hsn: '', price: 0, gst: 0, ask_aid: false }])}>Add row</Button></section><SaveBar /></form>;
}

function Lines({ start, save }) {
  const [lines, setLines] = useState(start);
  return <form {...form(save, lines)}>{[['doctor', 'Referring doctors', 'These appear in the list beside Referred by on the patient form.'], ['recommendation', 'Recommendation lines', 'These appear in the list beside Recommendations on the test and report screens.'], ['document', 'Documents enclosed', 'The documents that can be ticked under Documents enclosed on a report.']].map(([k, title, hint]) => {
    const set = (list) => setLines({ ...lines, [k]: list });
    return <section className="card" key={k}><h2>{title}</h2><small>{hint}</small>
      {lines[k].map((t, n) => <div className="row" key={n}><input aria-label={`${title} ${n + 1}`} maxLength="160" value={t} onChange={(e) => set(lines[k].map((v, x) => (x === n ? e.target.value : v)))} /><Button kind="small" onClick={() => set(lines[k].filter((_, x) => x !== n))}>Remove</Button></div>)}
      <Button kind="small" onClick={() => set([...lines[k], ''])}>Add line</Button></section>;
  })}<SaveBar /></form>;
}

function Counters({ start, save }) {
  const [c, setC] = useState(start);
  return <form {...form(save, c)}><section className="card"><h2>Next numbers</h2><small>Set these once to carry on from your old registers. A number that is already used cannot be given again.</small>
    <div className="form">{[['patient', 'Next patient number'], ['test', 'Next test number'], ['bill', 'Next bill number']].map(([k, label]) => <Field key={k} label={label} className="s3"><input type="number" min="1" required value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></Field>)}</div></section><SaveBar /></form>;
}

function Backup() {
  const { say, fail, refresh, hosted } = useApp();
  const { data, error, reload } = useLoad('/backup');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const work = (job) => async () => { setBusy(true); try { await job(); reload(); } catch (e) { fail(e); } setBusy(false); };
  if (hosted) return <section className="card"><h2>Save a backup</h2><p>This online copy does not keep backups by itself. The file holds patient data but not staff accounts.</p>
    <Button disabled={busy} onClick={work(async () => say(`Saved ${await download('/backup/download')}`))}>Save a backup to this PC</Button></section>;
  if (!data) return <Waiting error={error} />;
  return <>
    <section className="card"><h2>Back up now</h2><p>The server saves one backup file per day, refreshes it every hour while it runs, and keeps the last 30 days.</p>
      <Button kind="primary" disabled={busy} onClick={work(async () => { const r = await api('/backup', { body: {} }); r.copyError ? fail(new Error(`Saved, but the second copy failed: ${r.copyError}`)) : say('Backup saved'); })}>Back up now</Button>
      <dl className="facts"><div><dt>Last backup</dt><dd>{data.last ? new Date(data.last).toLocaleString('en-IN') : 'None yet'}</dd></div><div><dt>Daily backups kept</dt><dd>{data.count}</dd></div><div><dt>Folder</dt><dd>{data.folder}</dd></div><div><dt>Second folder</dt><dd>{data.copyFolder ?? 'Not set (BACKUP_COPY_DIR in server/.env)'}</dd></div></dl></section>
    <section className="card"><h2>Save or restore a file</h2><p>Backup files contain patient data, so keep them safe. Staff accounts are not included.</p>
      <div className="actions"><Button disabled={busy} onClick={work(async () => say(`Saved ${await download('/backup/download')}`))}>Save a backup to this PC</Button>
        <label className="btn">Restore a backup<input type="file" accept=".gz" hidden onChange={(e) => { setFile(e.target.files[0] ?? null); e.target.value = ''; }} /></label></div></section>
    {file && <Confirm title="Restore this backup?" action="Restore" onClose={() => setFile(null)} onYes={() => { const f = file; setFile(null); work(async () => { await api('/backup/restore', { body: f, raw: true, method: 'POST' }); say('Backup restored'); refresh(); })(); }}>
      <p>All patients, tests, bills and settings are replaced by the ones in <b>{file.name}</b>. The present data is first saved in the backup folder.</p></Confirm>}
  </>;
}

const ROLE = { admin: 'Admin (everything)', audiologist: 'Audiologist (patients, tests, bills)', reception: 'Reception (patients, bills)' };
function Users() {
  const { data, error, reload } = useLoad('/users');
  const [edit, setEdit] = useState(null);
  const { say, fail } = useApp();
  if (!data) return <Waiting error={error} />;
  const save = async () => { try { await api(edit.id ? `/users/${edit.id}` : '/users', { method: edit.id ? 'PUT' : 'POST', body: edit }); say('Account saved'); setEdit(null); reload(); } catch (e) { fail(e); } };
  const input = (k, props) => <input value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} {...props} />;
  return <><section className="card"><h2>Staff accounts</h2>
    {data.map((u) => <div className="row between" key={u.id}><span><b>{u.name}</b> ({u.username}), {ROLE[u.role]}{!u.active && ', switched off'}</span><Button kind="small" onClick={() => setEdit({ ...u, active: !!u.active, password: '' })}>Edit</Button></div>)}
    <Button kind="small" onClick={() => setEdit({ name: '', username: '', role: 'reception', password: '', active: true })}>Add account</Button></section>
    {edit && <form key={edit.id ?? 'new'} {...form(save)}><section className="card"><h2>{edit.id ? `Edit ${edit.username}` : 'New account'}</h2><div className="form">
      <Field label="Name" className="s3">{input('name', { required: true, autoFocus: true })}</Field>{!edit.id && <Field label="User name" className="s3">{input('username', { required: true, autoComplete: 'off' })}</Field>}
      <Field label="Role" className="s3"><select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label={edit.id ? 'New password (blank keeps the old one)' : 'Password'} className="s3">{input('password', { type: 'password', minLength: 8, required: !edit.id, autoComplete: 'new-password' })}</Field>
      {edit.id && <div className="s12"><Check label="Can sign in" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /></div>}</div>
      <div className="actions end"><Button onClick={() => setEdit(null)}>Cancel</Button><button className="btn primary">Save account</button></div></section></form>}</>;
}

function Account() {
  const { user, say, fail } = useApp();
  const [f, setF] = useState({ current: '', password: '', again: '' });
  const save = async () => {
    if (f.password !== f.again) { fail(new Error('The two new passwords are different.')); return; }
    try { await api('/password', { body: f }); say('Password changed'); setF({ current: '', password: '', again: '' }); } catch (e) { fail(e); }
  };
  return <form {...form(save)}><section className="card"><h2>{user.name}</h2><div className="form">{[['current', 'Current password', 'current-password'], ['password', 'New password', 'new-password'], ['again', 'New password again', 'new-password']].map(([k, label, ac]) => <Field key={k} label={label} className="s3"><input type="password" required minLength={k === 'current' ? undefined : 8} autoComplete={ac} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}</div></section><SaveBar /></form>;
}
