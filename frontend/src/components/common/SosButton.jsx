import { useState, useEffect } from 'react';
import { Siren, Phone, MapPin, CheckCircle } from 'lucide-react';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

// Other components (e.g. the assistant) can open the SOS window with:
//   window.dispatchEvent(new Event(OPEN_SOS_EVENT))
export const OPEN_SOS_EVENT = 'sahaay:open-sos';

const EMERGENCY_NUMBER = '112';

// Ask the browser for the current position (resolves to null if denied / unavailable)
const getLocation = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  });

const SosButton = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sentAlert, setSentAlert] = useState(null);

  const canUseSos = user && ['household', 'worker'].includes(user.role);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener(OPEN_SOS_EVENT, handler);
    return () => window.removeEventListener(OPEN_SOS_EVENT, handler);
  }, []);

  if (!canUseSos) return null;

  const close = () => {
    setOpen(false);
    setMessage('');
    setError('');
    setSentAlert(null);
  };

  const handleSend = async () => {
    setSending(true);
    setError('');
    try {
      const location = await getLocation();
      const { data } = await API.post('/sos', { ...(location || {}), message });
      setSentAlert(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send SOS. Please call 112 directly.');
    } finally {
      setSending(false);
    }
  };

  const hasLocation = sentAlert?.location?.lat != null && sentAlert?.location?.lng != null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="SOS Emergency"
        aria-label="SOS Emergency"
        className="fixed bottom-5 left-5 z-40 w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm shadow-lg ring-4 ring-red-200 cursor-pointer"
      >
        SOS
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[70]">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl">
            {sentAlert ? (
              <div className="text-center">
                <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-2" />
                <h3 className="text-lg font-bold text-slate-800">SOS Alert Sent</h3>
                <p className="text-sm text-slate-600 mt-1">
                  The Sahaay admin team has been alerted and will contact you on {user.phone}.
                </p>
                <p className="text-xs text-slate-500 mt-2 flex items-center justify-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {hasLocation ? (
                    <a
                      href={`https://www.google.com/maps?q=${sentAlert.location.lat},${sentAlert.location.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-700 hover:underline"
                    >
                      Your location was shared
                    </a>
                  ) : (
                    'Location could not be shared (permission denied)'
                  )}
                </p>

                <a
                  href={`tel:${EMERGENCY_NUMBER}`}
                  className="mt-5 flex items-center justify-center gap-2 w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-lg text-sm"
                >
                  <Phone className="w-4 h-4" /> Call {EMERGENCY_NUMBER} (Emergency)
                </a>
                <button
                  onClick={close}
                  className="mt-2 w-full border border-slate-300 py-2 rounded-lg text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-1">
                  <Siren className="w-5 h-5 text-red-600" />
                  <h3 className="text-lg font-bold text-slate-800">Emergency SOS</h3>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  This alerts the Sahaay admin team with your phone number, live location and your
                  current booking. In immediate danger, call {EMERGENCY_NUMBER}.
                </p>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-2.5 mb-3">
                    {error}
                  </div>
                )}

                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  What is happening? (optional)
                </label>
                <textarea
                  rows="2"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Worker is behaving badly / I am injured..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mb-4"
                />

                <button
                  onClick={handleSend}
                  disabled={sending}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg text-sm cursor-pointer disabled:opacity-50"
                >
                  {sending ? 'Sending alert & location...' : 'Send SOS Alert'}
                </button>

                <div className="flex gap-2 mt-2">
                  <a
                    href={`tel:${EMERGENCY_NUMBER}`}
                    className="flex-1 flex items-center justify-center gap-1.5 border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold py-2 rounded-lg text-sm"
                  >
                    <Phone className="w-4 h-4" /> Call {EMERGENCY_NUMBER}
                  </a>
                  <button
                    onClick={close}
                    disabled={sending}
                    className="flex-1 border border-slate-300 py-2 rounded-lg text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default SosButton;
