import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from './api.js';

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function Head({ title, sub, children }) {
  useEffect(() => { document.title = `${title} - Vardan Audiology`; }, [title]);
  return (
    <header className="head">
      <div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
      <div className="actions">{children}</div>
    </header>
  );
}

export const Button = ({ kind = '', className = '', ...props }) => <button type="button" className={`btn ${kind} ${className}`} {...props} />;

export function Field({ label, hint, className = '', children }) {
  return <div className={`field ${className}`}><label><span>{label}</span>{children}</label>{hint && <small>{hint}</small>}</div>;
}
export const Check = ({ label, hint, ...props }) => (
  <label className="check"><input type="checkbox" {...props} /><span>{label}{hint && <small>{hint}</small>}</span></label>
);

export function Tabs({ tabs, value, onChange }) {
  return (
    <nav className="tabs">
      {tabs.map(([id, label]) => (
        <button key={id} type="button" aria-current={value === id ? 'page' : undefined} className={value === id ? 'on' : ''} onClick={() => onChange(id)}>{label}</button>
      ))}
    </nav>
  );
}

// columns: [title, (row) => cell, 'right' | undefined]
export function Table({ columns, rows, empty, onRow }) {
  if (!rows.length) return <div className="card muted">{empty}</div>;
  return (
    <div className="table-wrap">
      <table className="list">
        <thead><tr>{columns.map(([t, , align], i) => <th key={i} className={align}>{t}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i} className={onRow ? 'link' : ''} onClick={onRow && (() => onRow(r))}>
              {columns.map(([, cell, align], j) => <td key={j} className={align}>{cell(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const PAGE_SIZE = 25; // the same as in src/app.js in the server
export function Pager({ page, total, onPage }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages < 2) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <span className="muted">Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total}</span>
      <Button kind="small" disabled={page === 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <label>Page <select value={page} onChange={(e) => onPage(+e.target.value)}>{Array.from({ length: pages }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select> of {pages}</label>
      <Button kind="small" disabled={page === pages} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  );
}

// Shows a long list a page at a time. Printing still gets every row.
export function PagedTable({ rows, ...props }) {
  const [page, setPage] = useState(1);
  const [printing, setPrinting] = useState(false);
  useEffect(() => setPage(1), [rows]);
  useEffect(() => {
    const start = () => flushSync(() => setPrinting(true));
    const end = () => setPrinting(false);
    window.addEventListener('beforeprint', start);
    window.addEventListener('afterprint', end);
    return () => { window.removeEventListener('beforeprint', start); window.removeEventListener('afterprint', end); };
  }, []);
  const shown = printing ? rows : rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <><Table rows={shown.length ? shown : rows.slice(0, PAGE_SIZE)} {...props} /><Pager page={page} total={rows.length} onPage={setPage} /></>;
}

// Online copies have no Chrome on the server, so there the browser's print window makes the PDF.
export function PdfButtons({ busy, onSave, onPrint }) {
  const { hosted } = useApp();
  return <>
    {!hosted && <Button disabled={busy} onClick={onSave}>{busy ? 'Working…' : 'Save as PDF'}</Button>}
    <Button kind="primary" disabled={busy} onClick={onPrint}>{hosted ? 'Print / Save as PDF' : 'Print'}</Button>
  </>;
}

export function useLoad(path) {
  const [state, setState] = useState({});
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    api(path).then((data) => live && setState({ data }), (error) => live && setState({ error: error.message }));
    return () => { live = false; };
  }, [path, turn]);
  return { ...state, reload: useCallback(() => setTurn((t) => t + 1), []) };
}
export const Waiting = ({ error }) => (error ? <div className="error" role="alert">{error}</div> : <p className="muted">Loading…</p>);

export function Confirm({ title, children, action, onYes, onClose }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose}>
      <h2>{title}</h2>
      <div>{children}</div>
      <div className="actions end">
        <Button onClick={onClose}>Cancel</Button>
        <Button kind="danger-fill" onClick={onYes}>{action}</Button>
      </div>
    </dialog>
  );
}

// Saves shortly after typing stops. Saves never overlap, and the newest value always wins.
export function useAutosave(save) {
  const [status, setStatus] = useState('');
  const box = useRef({ timer: 0, pending: null, running: null });
  const saver = useRef(save);
  saver.current = save;

  const flush = useCallback(async () => {
    const b = box.current;
    clearTimeout(b.timer);
    if (b.running) await b.running.catch(() => {});
    if (!b.pending) return;
    const value = b.pending.value;
    b.pending = null;
    b.running = saver.current(value);
    try {
      await b.running;
      if (!b.pending) setStatus('All changes saved');
    } catch (err) {
      b.pending ??= { value };
      setStatus(`Not saved: ${err.message}`);
      throw err;
    } finally {
      b.running = null;
    }
  }, []);

  const change = useCallback((value) => {
    const b = box.current;
    b.pending = { value };
    setStatus('Saving…');
    clearTimeout(b.timer);
    b.timer = setTimeout(() => flush().catch(() => {}), 700);
  }, [flush]);
  const cancel = useCallback(() => { clearTimeout(box.current.timer); box.current.pending = null; }, []);

  useEffect(() => {
    const warn = (e) => { if (box.current.pending || box.current.running) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); flush().catch(() => {}); };
  }, [flush]);
  return { status, change, flush, cancel };
}
export const SaveStatus = ({ status }) => <span role="status" className={status.startsWith('Not') ? 'status bad' : 'status'}>{status}</span>;

// Shrinks a paper sheet to fit the screen. Printing always uses the real size.
export function Paper({ children }) {
  const ref = useRef();
  const [zoom, setZoom] = useState(1);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / 1123)));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return <div ref={ref} className="paper"><div style={{ zoom }}>{children}</div></div>;
}
