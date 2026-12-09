// Demo payment helpers - 40% advance at booking, 60% balance after the job.
export const ADVANCE_PERCENT = 40;

export const splitAmount = (amount) => {
  const total = Math.round(Number(amount) || 0);
  const advance = Math.round((total * ADVANCE_PERCENT) / 100);
  return { total, advance, balance: total - advance };
};

export const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI', hint: 'GPay / PhonePe / Paytm' },
  { id: 'Card', label: 'Card', hint: 'Debit / Credit card' },
  { id: 'Cash', label: 'Cash', hint: 'Mark as paid in cash' },
];

export const paymentStatusColors = {
  'Advance Paid': 'bg-blue-100 text-blue-800',
  'Fully Paid': 'bg-green-100 text-green-800',
  Refunded: 'bg-slate-200 text-slate-700',
  Unpaid: 'bg-yellow-100 text-yellow-800',
};

// Amount still owed by the household for a booking
export const balanceDue = (b) => {
  if (b.paymentStatus === 'Advance Paid') return b.balanceAmount;
  if (!b.paymentStatus || b.paymentStatus === 'Unpaid') return b.amount;
  return 0;
};

export const lastTransaction = (b) => (b.payments?.length ? b.payments[b.payments.length - 1] : null);
