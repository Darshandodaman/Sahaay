import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, X, Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { getAssistantReply } from '../../utils/assistantBrain';
import { OPEN_SOS_EVENT } from '../common/SosButton';

// Browser speech recognition (Chrome / Edge). Not available in every browser.
const SpeechRecognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const LANGUAGES = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
];

const QUICK_PROMPTS = {
  household: ['Find a plumber near me', 'Show my bookings', 'How does payment work?'],
  worker: ['Show my job requests', 'Update my profile', 'What is the PIN?'],
  admin: ['Open admin panel', 'How does payment work?'],
  guest: ['How does payment work?', 'Register', 'Login'],
};

const speak = (text) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-IN';
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
};

const Assistant = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [listening, setListening] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [categories, setCategories] = useState([]);
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: 'Hi! I am the Sahaay assistant. Type or tap the mic and say what you need, e.g. "find an electrician in Vidyanagar".',
    },
  ]);

  const recognitionRef = useRef(null);
  const listEndRef = useRef(null);

  useEffect(() => {
    API.get('/workers/categories')
      .then(({ data }) => setCategories(data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  // stop mic / speech when the panel closes or the component unmounts
  useEffect(() => {
    if (!open) {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    }
  }, [open]);
  useEffect(() => () => recognitionRef.current?.abort(), []);

  const handleSend = (text) => {
    const message = String(text || '').trim();
    if (!message) return;

    const result = getAssistantReply(message, { user, categories });
    setMessages((prev) => [...prev, { from: 'user', text: message }, { from: 'bot', text: result.reply }]);
    setInput('');

    if (voiceReplies) speak(result.reply);
    if (result.navigate) navigate(result.navigate);
    if (result.openSos) {
      setOpen(false);
      window.dispatchEvent(new Event(OPEN_SOS_EVENT));
    }
  };

  const toggleListening = () => {
    if (!SpeechRecognition) return;

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      handleSend(transcript);
    };
    recognition.onerror = (event) => {
      const reason =
        event.error === 'not-allowed'
          ? 'Microphone permission was denied. Allow mic access in your browser to use voice.'
          : event.error === 'no-speech'
            ? 'I did not hear anything. Please try again.'
            : 'Voice input stopped. Please try again or type your message.';
      setMessages((prev) => [...prev, { from: 'bot', text: reason }]);
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    window.speechSynthesis?.cancel();
    recognition.start();
    setListening(true);
  };

  const quickPrompts = QUICK_PROMPTS[user?.role] || QUICK_PROMPTS.guest;

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          title="Sahaay Assistant"
          aria-label="Open Sahaay Assistant"
          className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-lg flex items-center justify-center cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm h-[32rem] max-h-[calc(100vh-6rem)] bg-white rounded-xl shadow-xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-bold text-amber-400">Sahaay Assistant</p>
              <p className="text-[11px] text-slate-400">Voice & text help</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setVoiceReplies((v) => !v);
                  window.speechSynthesis?.cancel();
                }}
                title={voiceReplies ? 'Mute spoken replies' : 'Speak replies aloud'}
                className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                {voiceReplies ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setOpen(false)}
                title="Close"
                className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                    m.from === 'user'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {listening && <p className="text-xs text-center text-slate-500">Listening... speak now</p>}
            <div ref={listEndRef} />
          </div>

          {/* Quick prompts */}
          <div className="px-3 pt-2 flex flex-wrap gap-1.5 border-t border-slate-200">
            {quickPrompts.map((p) => (
              <button
                key={p}
                onClick={() => handleSend(p)}
                className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-full cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="p-3 flex items-center gap-2"
          >
            {SpeechRecognition && (
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                title="Voice language"
                className="border border-slate-300 rounded-lg px-1.5 py-2 text-xs bg-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
            />
            {SpeechRecognition && (
              <button
                type="button"
                onClick={toggleListening}
                title={listening ? 'Stop listening' : 'Speak'}
                className={`p-2 rounded-lg cursor-pointer ${
                  listening ? 'bg-red-600 text-white' : 'bg-slate-900 text-white hover:bg-slate-700'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
            <button
              type="submit"
              title="Send"
              className="p-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default Assistant;
