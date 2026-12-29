import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { download } from '../api.js';
import { BillSheet } from '../Sheets.jsx';
import { Button, Head, Paper, useApp, useLoad, Waiting } from '../ui.jsx';

export default function Bill() {
  const { id } = useParams();
  const go = useNavigate();
  const { clinic, say, fail } = useApp();
  const { data, error } = useLoad(`/bills/${id}`);
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const ready = !!data;
  // "Save and print" opens the print window once; a reload of the page does not.
  useEffect(() => {
    if (!ready || !params.has('print')) return undefined;
    window.history.replaceState(window.history.state, '', `/bills/${id}`);
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [ready]);
  if (!data) return <Waiting error={error} />;
  const { bill, patient } = data;
  return <>
    <Head title={`Bill ${bill.no}: ${patient.name}`}>
      <Button onClick={() => go(`/patients/${patient.id}`)}>Back</Button><Button onClick={() => go(`/bills/${id}/edit`)}>Edit bill</Button>
      <Button disabled={busy} onClick={() => { setBusy(true); download(`/pdf/bill/${id}`).then((n) => say(`Saved ${n}`), fail).finally(() => setBusy(false)); }}>{busy ? 'Working…' : 'Save as PDF'}</Button>
      <Button kind="primary" onClick={() => window.print()}>Print</Button>
    </Head>
    <Paper><BillSheet bill={bill} patient={patient} clinic={clinic} /></Paper>
  </>;
}
