import { Fragment, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { amountInWords, computeBill, money, PAYMENT_MODES } from '../../shared/billing.js';
import { api, showDate, today } from '../api.js';
import { Button, Field, Head, useApp, useLoad, Waiting } from '../ui.jsx';

const newItem = () => ({ name: '', hsn: '', qty: 1, rate: '', gst: 0, is_aid: false, brand: '', model: '', serial_no: '', warranty_till: '' });
const newPayment = (amount = '') => ({ pay_date: today(), mode: 'Cash', amount });

export default function BillForm() {
  const { id, patientId } = useParams();
  const testId = useSearchParams()[0].get('test');
  const go = useNavigate();
  const { say, fail } = useApp();
  const { data: settings, error } = useLoad('/settings');
  const [patient, setPatient] = useState(null);
  const [test, setTest] = useState(null);
  const [bill, setBill] = useState({ bill_date: today(), discount: '', note: '', items: [newItem()], payments: [newPayment()] });
  // Until a payment is typed, the first one follows the total.
  const [follow, setFollow] = useState(!id);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (id) {
      api(`/bills/${id}`).then(({ bill: b, patient: p }) => {
        setPatient(p);
        if (b.test_id) setTest({ no: b.test_no, test_date: b.test_date });
        setBill({ ...b, discount: b.discount || '', items: b.items.map((i) => ({ ...i, is_aid: !!i.is_aid, warranty_till: i.warranty_till ?? '' })) });
      }, fail);
    } else {
      api(`/patients/${patientId}`).then((r) => setPatient(r.patient), fail);
      if (testId) api(`/tests/${testId}`).then((r) => setTest(r.test), fail);
    }
  }, []);
  if (!patient || !settings) return <Waiting error={error} />;

  const total = computeBill({ items: bill.items, discount: bill.discount }).total;
  const payments = follow && bill.payments.length ? [{ ...bill.payments[0], amount: total }, ...bill.payments.slice(1)] : bill.payments;
  const sums = computeBill({ items: bill.items, discount: bill.discount, payments });
  const change = (k, v) => setBill((b) => ({ ...b, [k]: v }));
  const item = (n, c) => change('items', bill.items.map((i, x) => (x === n ? { ...i, ...c } : i)));
  const pay = (n, c) => { if ('amount' in c) setFollow(false); change('payments', payments.map((p, x) => (x === n ? { ...p, ...c } : p))); };
  const pick = (n, name) => {
    const p = settings.prices.find((x) => x.name === name);
    item(n, p ? { name, hsn: p.hsn, rate: p.price || '', gst: p.gst, is_aid: !!p.ask_aid } : { name });
  };
  const missing = bill.items.some((i) => i.is_aid && !(i.brand && i.model && i.serial_no && i.warranty_till));
  const save = async (print) => {
    setBusy(true);
    try {
      const r = await api(id ? `/bills/${id}` : '/bills', { method: id ? 'PUT' : 'POST', body: { ...bill, payments, patient_id: patient.id, test_id: testId } });
      say(`Bill ${r.no} saved`);
      go(print ? `/bills/${r.id}?print` : `/patients/${patient.id}`, { replace: true });
    } catch (e) { fail(e); setBusy(false); }
  };
  const box = (n, k, label, props) => <input aria-label={label} value={bill.items[n][k]} onChange={(e) => item(n, { [k]: e.target.value })} {...props} />;
  return <form onSubmit={(e) => { e.preventDefault(); save(e.nativeEvent.submitter?.value === 'print'); }}>
    <Head title={`${id ? `Bill ${bill.no}` : 'New bill'}: ${patient.name}`} sub={`Patient No. ${patient.no}${test ? `, for test ${test.no} of ${showDate(test.test_date)}` : ''}`}><Button onClick={() => go(`/patients/${patient.id}`)}>Patient page</Button></Head>
    <section className="card">
      <div className="card-head"><label className="inline">Bill date <input type="date" required value={bill.bill_date} onChange={(e) => change('bill_date', e.target.value)} /></label><small>Rates are before GST.</small></div>
      <datalist id="prices">{settings.prices.map((p) => <option key={p.name} value={p.name} />)}</datalist>
      <div className="table-wrap"><table className="items">
        <thead><tr><th>Item</th><th>HSN/SAC</th><th>Qty</th><th>Rate (₹)</th><th>GST %</th><th className="right">Amount</th><th /></tr></thead>
        <tbody>{bill.items.map((i, n) => <Fragment key={n}>
          <tr>
            <td><input aria-label="Item" list="prices" required autoFocus={n > 0 || !id} maxLength="200" placeholder="Choose from the price list or type" value={i.name} onChange={(e) => pick(n, e.target.value)} /></td>
            <td>{box(n, 'hsn', 'HSN/SAC', { maxLength: 20 })}</td>
            <td>{box(n, 'qty', 'Qty', { type: 'number', min: 0.01, step: 'any', required: true })}</td>
            <td>{box(n, 'rate', 'Rate', { type: 'number', min: 0, step: 0.01, required: true })}</td>
            <td>{box(n, 'gst', 'GST %', { type: 'number', min: 0, max: 100, step: 'any' })}</td>
            <td className="right">₹{money(sums.amounts[n])}</td>
            <td className="right"><Button kind="small" onClick={() => item(n, { is_aid: !i.is_aid })}>{i.is_aid ? 'Not an aid' : 'Aid details'}</Button> <Button kind="small" disabled={bill.items.length === 1} onClick={() => change('items', bill.items.filter((_, x) => x !== n))}>Remove</Button></td>
          </tr>
          {i.is_aid && <tr className="aid"><td colSpan="7"><div>
            <Field label="Brand">{box(n, 'brand', 'Brand', { maxLength: 100 })}</Field><Field label="Model">{box(n, 'model', 'Model', { maxLength: 100 })}</Field>
            <Field label="Serial No.">{box(n, 'serial_no', 'Serial No.', { maxLength: 100 })}</Field><Field label="Warranty till">{box(n, 'warranty_till', 'Warranty till', { type: 'date' })}</Field>
          </div></td></tr>}
        </Fragment>)}</tbody>
      </table></div>
      {missing && <p className="notice">Some hearing aid details are blank. You can still save, but the warranty list will be incomplete.</p>}
      <Button kind="small" onClick={() => change('items', [...bill.items, newItem()])}>Add item</Button>
    </section>
    <div className="two">
      <section className="card">
        <h2>Payment received</h2>
        {payments.map((p, n) => <div className="row pay" key={n}>
          <input type="date" aria-label="Payment date" required value={p.pay_date} onChange={(e) => pay(n, { pay_date: e.target.value })} />
          <select aria-label="Payment mode" value={p.mode} onChange={(e) => pay(n, { mode: e.target.value })}>{PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}</select>
          <input type="number" min="0" step="0.01" aria-label="Payment amount" onFocus={(e) => e.target.select()} value={p.amount} onChange={(e) => pay(n, { amount: e.target.value })} />
          <Button kind="small" onClick={() => { setFollow(false); change('payments', payments.filter((_, x) => x !== n)); }}>Remove</Button>
        </div>)}
        <Button kind="small" onClick={() => { setFollow(false); change('payments', [...payments, newPayment(sums.balance > 0 ? sums.balance : '')]); }}>Add payment</Button>
        <Field label="Note on the bill"><input maxLength="500" value={bill.note} onChange={(e) => change('note', e.target.value)} /></Field>
      </section>
      <section className="card"><dl className="sums">
        <dt>Subtotal</dt><dd>₹{money(sums.subtotal)}</dd>
        <dt><label htmlFor="discount">Discount (₹)</label></dt><dd><input id="discount" type="number" min="0" step="0.01" value={bill.discount} onChange={(e) => change('discount', e.target.value)} /></dd>
        {sums.gst > 0 && <><dt>CGST</dt><dd>₹{money(sums.cgst)}</dd><dt>SGST</dt><dd>₹{money(sums.sgst)}</dd></>}
        <dt className="total">Total</dt><dd className="total">₹{money(sums.total)}</dd>
        <dt>Paid</dt><dd>₹{money(sums.paid)}</dd><dt>Balance</dt><dd className={sums.balance < 0 ? 'due' : ''}>₹{money(sums.balance)}</dd>
      </dl><small>{amountInWords(sums.total)}</small></section>
    </div>
    <div className="actions end"><button className="btn" disabled={busy}>Save</button><button className="btn primary" value="print" disabled={busy}>Save and print</button></div>
  </form>;
}
