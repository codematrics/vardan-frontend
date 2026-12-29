// Money is worked out in whole paise so that totals never drift.
export const PAYMENT_MODES = ['Cash', 'UPI', 'Card'];

const paise = (v) => Math.round((Number(v) || 0) * 100 + 1e-6);
const rupees = (p) => p / 100;

// Rates are before GST. A discount lowers the taxable value of every line in proportion.
export function computeBill({ items = [], discount = 0, payments = [] }) {
  const lines = items.map((it) => Math.round((Number(it.qty) || 0) * paise(it.rate)));
  const subtotal = lines.reduce((a, b) => a + b, 0);
  const off = Math.min(Math.max(paise(discount), 0), subtotal);
  let left = off;
  let gst = 0;
  lines.forEach((amount, i) => {
    const share = i === lines.length - 1 ? left : Math.min(left, subtotal ? Math.round((off * amount) / subtotal) : 0);
    left -= share;
    gst += Math.round(((amount - share) * (Number(items[i].gst) || 0)) / 100);
  });
  const total = subtotal - off + gst;
  const paid = payments.reduce((a, p) => a + paise(p.amount), 0);
  const cgst = Math.floor(gst / 2);
  return {
    amounts: lines.map(rupees), subtotal: rupees(subtotal), discount: rupees(off), gst: rupees(gst),
    cgst: rupees(cgst), sgst: rupees(gst - cgst), total: rupees(total), paid: rupees(paid), balance: rupees(total - paid),
  };
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function words(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  for (const [size, name] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]) {
    if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
  }
  return '';
}

export function amountInWords(value) {
  const p = paise(value);
  const whole = Math.floor(p / 100);
  const part = p % 100;
  return `Rupees ${words(whole) || 'Zero'}${part ? ` and ${words(part)} Paise` : ''} Only`;
}

export const money = (v) =>
  Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
