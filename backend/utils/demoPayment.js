const crypto = require('crypto');

const PAYMENT_METHODS = ['UPI', 'Card', 'Cash'];
const ADVANCE_PERCENT = 0.4;

// Split a booking amount into 40% advance and 60% balance (rupees, whole numbers)
const splitAmount = (amount) => {
  const total = Math.round(Number(amount) || 0);
  const advance = Math.round(total * ADVANCE_PERCENT);
  return { total, advance, balance: total - advance };
};

// Fake transaction id for the demo gateway, e.g. DEMO-ADV-1A2B3C4D5E
const demoTransactionId = (prefix) =>
  `DEMO-${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

const normalizeMethod = (method) =>
  PAYMENT_METHODS.find((m) => m.toLowerCase() === String(method || '').toLowerCase()) || 'UPI';

module.exports = { splitAmount, demoTransactionId, normalizeMethod, PAYMENT_METHODS };
