import { useState } from 'react';
import { CheckCircle, ShieldCheck } from 'lucide-react';
import { PAYMENT_METHODS } from '../../utils/payment';

/**
 * Demo payment window (no real money moves).
 *
 * props:
 *  title       - heading, e.g. "Pay 40% Advance"
 *  rows        - [{ label, value, strong? }] price breakdown
 *  payAmount   - amount charged now
 *  onPay       - async (method) => transactionId   (throw to show an error)
 *  onClose     - close without paying
 *  onDone      - called after the success screen
 */
const DemoPaymentModal = ({ title, rows = [], payAmount, onPay, onClose, onDone }) => {
  const [method, setMethod] = useState('UPI');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [transactionId, setTransactionId] = useState('');

  const handlePay = async () => {
    setPaying(true);
    setError('');
    try {
      // short pause so it feels like a gateway
      await new Promise((resolve) => setTimeout(resolve, 900));
      const txn = await onPay(method);
      setTransactionId(txn || 'DEMO');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[60]">
      <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl">
        {transactionId ? (
          <div className="text-center py-2">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-2" />
            <h3 className="text-lg font-bold text-slate-800">Payment Successful</h3>
            <p className="text-sm text-slate-600 mt-1">₹{payAmount} paid via {method}</p>
            <p className="text-[11px] text-slate-400 mt-1 break-all">Txn ID: {transactionId}</p>
            <button
              onClick={onDone}
              className="mt-5 w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold py-2.5 rounded-lg text-sm cursor-pointer"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-lg font-bold text-slate-800">{title}</h3>
              <span className="text-[10px] font-bold tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                DEMO MODE
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              This is a demo payment. No real money is charged.
            </p>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 mb-4">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className={`flex justify-between px-3 py-2 text-sm ${
                    row.strong ? 'font-bold text-slate-800' : 'text-slate-600'
                  }`}
                >
                  <span>{row.label}</span>
                  <span>{row.value}</span>
                </div>
              ))}
            </div>

            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  title={m.hint}
                  className={`border rounded-lg py-2 text-sm font-semibold cursor-pointer ${
                    method === m.id
                      ? 'border-amber-500 bg-amber-50 text-amber-800'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-2.5 mb-3">
                {error}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={paying}
                className="flex-1 border border-slate-300 py-2 rounded-lg text-sm font-medium text-slate-700 cursor-pointer disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handlePay}
                disabled={paying}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold py-2 rounded-lg text-sm cursor-pointer disabled:opacity-50"
              >
                {paying ? 'Processing...' : `Pay ₹${payAmount}`}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1 text-[11px] text-slate-400 mt-3">
              <ShieldCheck className="w-3.5 h-3.5" /> Sahaay demo gateway
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default DemoPaymentModal;
