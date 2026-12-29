import { amountInWords, computeBill, money } from '../shared/billing.js';
import { showDate } from './api.js';
import { Audiogram, Symbol } from './Audiogram.jsx';
import { ptaOf } from './TestFields.jsx';

const Line = ({ label, children, grow }) => <span className={`line ${grow ? 'grow' : ''}`}><b>{label}</b><u>{children || '\u00a0'}</u></span>;
const Letterhead = ({ clinic, title, tag }) => (
  <header className="letterhead">
    <div className="brand">
      {clinic.logo && <img src={clinic.logo} alt="" className={clinic.logoHasName ? 'large' : ''} />}
      {(!clinic.logoHasName || !clinic.logo) && <div><strong>{clinic.name}</strong><em>{clinic.tagline}</em></div>}
    </div>
    {title && <h1>{title}</h1>}
    <address>{tag && <span className="tag">{tag}</span>}{clinic.address}{clinic.mobile && <b>Mob.: {clinic.mobile}</b>}{clinic.gstin && <span>GSTIN: {clinic.gstin}</span>}</address>
  </header>
);
const Sign = ({ clinic, role }) => (
  <div className="sign">
    {clinic.signature && <img src={clinic.signature} alt="" />}
    <hr /><b>{clinic.audiologist}</b><span>{clinic.qualification}</span>{clinic.crr && <span>CRR No.: {clinic.crr}</span>}<strong>{role}</strong>
  </div>
);

export function ReportSheet({ test, patient, clinic }) {
  const { evaluation: ev, tuning: t } = test;
  const both = (p) => [p.R && `R: ${p.R}`, p.L && `L: ${p.L}`].filter(Boolean).join(', ');
  const extra = [['Rinne', both(t.rinne)], ['Weber', t.weber], ['Otoscopy', both(t.otoscopy)], ['Tympanometry', both(t.tymp)], ['Reliability', test.reliability], ['Notes', test.notes]].filter(([, v]) => v);
  const percent = (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}%` : v);
  const rows = [['Average PTA', ptaOf(test, 'R'), ptaOf(test, 'L')], ['SRT', ev.srt.R, ev.srt.L], ['SOS', percent(ev.sds.R), percent(ev.sds.L)], ['UCL', ev.ucl.R, ev.ucl.L], ['MCL', ev.mcl.R, ev.mcl.L]];
  const key = [['AC', 'AC'], ['AC Masked', 'AC', { masked: true }], ['AC No Response', 'AC', { nr: true }], ['BC', 'BC'], ['BC Masked', 'BC', { masked: true }]];
  return (
    <article className="sheet report">
      <Letterhead clinic={clinic} title="Audiological Evaluation Report" />
      <div className="lines">
        <p><Line label="No."><span className="no">{test.no}</span></Line><i /><Line label="Date">{showDate(test.test_date)}</Line></p>
        <p><Line label="Name" grow>{patient.name}</Line><Line label="Age">{test.age}</Line><Line label="Sex">{patient.sex}</Line><Line label="Referred by" grow>{patient.referred_by}</Line></p>
        <p><Line label="Chief Complaint" grow>{test.complaint}</Line></p>
      </div>
      <div className="report-body">
        <div>
          <div className="charts">
            <figure><figcaption className="right-ear">Right Ear</figcaption><Audiogram ear="R" thresholds={test.thresholds} /></figure>
            <figure><figcaption className="left-ear">Left Ear</figcaption><Audiogram ear="L" thresholds={test.thresholds} /></figure>
          </div>
          {extra.length > 0 && <p className="extra">{extra.map(([k, v]) => <span key={k}><b>{k}:</b> {v}</span>)}</p>}
          <div className="findings">
            <div><h2>Audiological Interpretation</h2><pre>{test.interpretation}</pre></div>
            <div><h2>Recommendations</h2><pre>{test.recommendations}</pre>
              {test.documents.length > 0 && <><h2>Documents Enclosed</h2><ol>{test.documents.map((d) => <li key={d}>{d}</li>)}</ol></>}
            </div>
          </div>
        </div>
        <aside>
          <h2>Hearing Evaluation Test</h2>
          <table><thead><tr><th>Test</th><th className="right-ear">Right</th><th className="left-ear">Left</th></tr></thead>
            <tbody>{rows.map(([k, r, l]) => <tr key={k}><th>{k}</th><td>{r}</td><td>{l}</td></tr>)}</tbody></table>
          <h2>Audiogram Key</h2>
          <table className="key"><thead><tr><th>Symbol</th><th className="right-ear">Right</th><th className="left-ear">Left</th></tr></thead>
            <tbody>{key.map(([label, s, p]) => (
              <tr key={label}><th>{label}</th>{['R', 'L'].map((e) => <td key={e}><svg viewBox="-12 -8 24 19" width="26" height="19"><Symbol series={e + s} {...p} /></svg></td>)}</tr>
            ))}</tbody></table>
          <Sign clinic={clinic} role="Audiologist" />
        </aside>
      </div>
    </article>
  );
}

function BillCopy({ bill, patient, clinic, tag }) {
  const sums = computeBill(bill);
  return (
    <section className="bill-copy">
      <Letterhead clinic={clinic} tag={tag} />
      <h1>{clinic.gstin && sums.gst > 0 ? 'Tax Invoice' : 'Bill'}</h1>
      <div className="lines">
        <p><Line label="Bill No."><span className="no">{bill.no}</span></Line><i /><Line label="Date">{showDate(bill.bill_date)}</Line></p>
        <p><Line label="Name" grow>{patient.name}</Line><Line label="Patient No.">{patient.no}</Line></p>
        <p><Line label="Mobile">{patient.mobile}</Line>{bill.test_no && <Line label="Test No.">{bill.test_no}</Line>}</p>
      </div>
      <table>
        <thead><tr><th>#</th><th>Item</th><th>HSN/SAC</th><th>Qty</th><th>Rate</th><th>GST</th><th>Amount</th></tr></thead>
        <tbody>{bill.items.map((i, n) => (
          <tr key={n}><td>{n + 1}</td>
            <td>{i.name}{!!i.is_aid && <small>{[[i.brand, i.model].filter(Boolean).join(' '), i.serial_no && `Serial No. ${i.serial_no}`, i.warranty_till && `Warranty till ${showDate(i.warranty_till)}`].filter(Boolean).join(', ')}</small>}</td>
            <td>{i.hsn}</td><td>{i.qty}</td><td className="right">{money(i.rate)}</td><td>{Number(i.gst) ? `${Number(i.gst)}%` : 'Exempt'}</td><td className="right">{money(sums.amounts[n])}</td></tr>
        ))}</tbody>
      </table>
      <div className="bill-end">
        <div><h2>Amount in words</h2><b>{amountInWords(sums.total)}</b>
          {bill.payments.length > 0 && <><h2>Payment</h2>{bill.payments.map((p, n) => <p key={n}>{showDate(p.pay_date)}: {p.mode} ₹{money(p.amount)}</p>)}</>}
          {bill.note && <><h2>Note</h2><p>{bill.note}</p></>}
        </div>
        <dl>
          <dt>Subtotal</dt><dd>{money(sums.subtotal)}</dd>
          {sums.discount > 0 && <><dt>Discount</dt><dd>-{money(sums.discount)}</dd></>}
          {sums.gst > 0 && <><dt>CGST</dt><dd>{money(sums.cgst)}</dd><dt>SGST</dt><dd>{money(sums.sgst)}</dd></>}
          <dt className="total">Total</dt><dd className="total">₹{money(sums.total)}</dd>
          <dt>Paid</dt><dd>{money(sums.paid)}</dd><dt>Balance</dt><dd>{money(sums.balance)}</dd>
        </dl>
      </div>
      <footer><div><ul><li>Goods once sold will not be taken back or exchanged.</li><li>E. &amp; O. E.</li></ul><strong>Thank you for the order</strong></div><Sign clinic={clinic} role="Authorised signatory" /></footer>
    </section>
  );
}
export const BillSheet = (props) => (
  <article className="sheet bill">
    <BillCopy {...props} tag="Patient copy" />
    {props.clinic.billPrint === 'two' && <BillCopy {...props} tag="Clinic copy" />}
  </article>
);
