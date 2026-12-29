import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { showDate } from '../api.js';
import { BillSheet, ReportSheet } from '../Sheets.jsx';
import { useApp, useLoad, Waiting } from '../ui.jsx';

// The bare page that the server turns into a PDF.
export default function Print() {
  const { kind, id } = useParams();
  const { clinic } = useApp();
  const { data, error } = useLoad({ report: `/tests/${id}`, bill: `/bills/${id}`, patient: `/patients/${id}/everything` }[kind]);
  const ask = useSearchParams()[0].has('print'); // opened by a person, not by the server
  const ready = !!data;
  useEffect(() => {
    if (!ready || !ask) return undefined;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [ready, ask]);
  if (!data) return <Waiting error={error} />;
  const { patient: p } = data;
  return (
    <div data-print-ready className="print-only">
      {kind === 'report' && <ReportSheet test={data.test} patient={p} clinic={clinic} />}
      {kind === 'bill' && <BillSheet bill={data.bill} patient={p} clinic={clinic} />}
      {kind === 'patient' && <>
        <article className="sheet summary">
          <h1>Patient record: {p.name}</h1><p>{clinic.name}</p>
          <dl>{[['Patient No.', p.no], ['Age', p.age], ['Sex', p.sex], ['Mobile', p.mobile], ['Address', p.address], ['Referred by', p.referred_by],
            ['Registered', showDate(p.reg_date)], ['Consent recorded', showDate(p.consent_date)], ['Tests', data.tests.length], ['Bills', data.bills.length]]
            .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v === '' ? '—' : v}</dd></div>)}</dl>
        </article>
        {data.tests.map((t) => <ReportSheet key={`t${t.id}`} test={t} patient={p} clinic={clinic} />)}
        {data.bills.map((b) => <BillSheet key={`b${b.id}`} bill={b} patient={p} clinic={{ ...clinic, billPrint: 'one' }} />)}
      </>}
    </div>
  );
}
