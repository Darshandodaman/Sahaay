// Rule-based brain for the Sahaay assistant (no external AI service, works offline).
// Understands English plus common Hindi / Kannada words, so voice input in those
// languages also works for the most common requests.
import { WORK_TYPES } from './types.js';

// Words that point to a service category (matched against the category list from the server)
const CATEGORY_KEYWORDS = {
  Electrician: ['electrician', 'electric', 'wiring', 'switch', 'fan', 'light', 'bijli', 'बिजली', 'इलेक्ट्रीशियन', 'ವಿದ್ಯುತ್', 'ಎಲೆಕ್ಟ್ರಿಷಿಯನ್'],
  Plumber: ['plumber', 'plumbing', 'tap', 'pipe', 'leak', 'nal', 'नल', 'प्लंबर', 'ಪ್ಲಂಬರ್', 'ನಲ್ಲಿ'],
  Cleaner: ['cleaner', 'cleaning', 'clean', 'safai', 'सफाई', 'ಸ್ವಚ್ಛ', 'ಕ್ಲೀನ್'],
  Carpenter: ['carpenter', 'furniture', 'wood', 'door', 'badhai', 'बढ़ई', 'ಬಡಗಿ'],
  Painter: ['painter', 'paint', 'painting', 'पेंटर', 'ಪೇಂಟರ್', 'ಬಣ್ಣ'],
  Cook: ['cook', 'cooking', 'chef', 'khana', 'खाना', 'रसोइया', 'ಅಡುಗೆ'],
  Maid: ['maid', 'housekeeping', 'utensils', 'laundry', 'kaamwali', 'बाई', 'ಮನೆಕೆಲಸ'],
  Babysitter: ['babysitter', 'nanny', 'baby', 'child care', 'childcare', 'आया', 'ಮಕ್ಕಳ'],
  'Elder Care': ['elder', 'old age', 'senior', 'caretaker', 'attendant', 'बुजुर्ग', 'ಹಿರಿಯ'],
  Driver: ['driver', 'drive', 'chauffeur', 'ड्राइवर', 'ಚಾಲಕ', 'ಡ್ರೈವರ್'],
  Gardener: ['gardener', 'garden', 'lawn', 'plants', 'mali', 'माली', 'ತೋಟ'],
  'AC / Appliance Repair': ['ac', 'air conditioner', 'fridge', 'refrigerator', 'washing machine', 'appliance', 'एसी', 'ಎಸಿ'],
  'Pest Control': ['pest', 'cockroach', 'termite', 'mosquito', 'rat', 'कीड़े', 'ಕೀಟ'],
};

const has = (text, words) => words.some((w) => text.includes(w));

// word-boundary match for short English words (so "ac" does not match "place")
const hasWord = (text, word) =>
  /^[a-z ]+$/.test(word) ? new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(text) : text.includes(word);

const detectCategory = (text, categories) => {
  // 1. exact category names from the server (covers categories added by admin)
  const names = categories.map((c) => (typeof c === 'object' ? c.name : c)).filter(Boolean);
  const direct = names.find((n) => text.includes(n.toLowerCase()));
  if (direct) return direct;

  // 2. keywords / Hindi / Kannada words
  for (const [category, words] of Object.entries(CATEGORY_KEYWORDS)) {
    if (words.some((w) => hasWord(text, w))) {
      // use the server's spelling if it exists
      return names.find((n) => n.toLowerCase() === category.toLowerCase()) || category;
    }
  }
  return '';
};

// "plumber in Vidyanagar" / "near Keshwapur" -> "Vidyanagar"
const detectArea = (text) => {
  const match = text.match(/\b(?:in|near|at|around)\s+([a-z][a-z\s]{2,30}?)(?:\s+(?:for|with|who|under|cheap|today|tomorrow|please)\b|[,.?!]|$)/);
  if (!match) return '';
  const area = match[1].trim();
  if (['my area', 'me', 'my home', 'my house', 'home'].includes(area)) return '';
  return area.replace(/\b\w/g, (c) => c.toUpperCase());
};

const detectSort = (text) => {
  if (has(text, ['cheap', 'cheapest', 'low price', 'lowest', 'budget', 'sasta', 'सस्ता', 'ಕಡಿಮೆ'])) return 'price_low';
  if (has(text, ['expensive', 'premium', 'highest price'])) return 'price_high';
  if (has(text, ['experienced', 'experience', 'senior'])) return 'experience';
  if (has(text, ['near me', 'nearby', 'nearest', 'close to me', 'पास', 'ಹತ್ತಿರ'])) return 'nearest';
  if (has(text, ['most reviews', 'popular'])) return 'reviews';
  if (has(text, ['new worker', 'newest'])) return 'newest';
  if (has(text, ['best', 'top', 'rated', 'good', 'achha', 'अच्छा', 'ಒಳ್ಳೆಯ'])) return 'rating';
  return '';
};

const detectWorkType = (text) => {
  if (has(text, ['full time', 'full-time', 'fulltime'])) return 'Full-time';
  if (has(text, ['part time', 'part-time', 'parttime'])) return 'Part-time';
  if (has(text, ['one time', 'one-time', 'single visit'])) return 'One-time Visit';
  return '';
};

const detectSkill = (text) => {
  if (has(text, ['expert', 'professional'])) return 'Expert';
  if (has(text, ['helper'])) return 'Helper';
  if (has(text, ['skilled'])) return 'Skilled';
  return '';
};

const SORT_LABELS = {
  price_low: 'lowest price first',
  price_high: 'highest price first',
  experience: 'most experienced first',
  nearest: 'nearest to your address first',
  reviews: 'most reviewed first',
  newest: 'newest first',
  rating: 'highest rated first',
};

/**
 * Work out a reply (and optional action) for what the user said.
 * Returns { reply, navigate?, openSos? }
 */
export const getAssistantReply = (rawText, { user, categories = [] }) => {
  const text = ` ${String(rawText || '').toLowerCase().trim()} `;
  const role = user?.role;

  // ---- Emergency first ----
  if (has(text, ['sos', 'emergency', 'danger', 'unsafe', 'help me', 'save me', 'police', 'ambulance', 'bachao', 'बचाओ', 'मदद', 'ಸಹಾಯ', 'ತುರ್ತು'])) {
    if (role === 'household' || role === 'worker') {
      return {
        reply: 'Opening the SOS emergency window now. Press "Send SOS Alert" to alert our team with your location, or call 112 directly.',
        openSos: true,
      };
    }
    return { reply: 'If you are in danger, please call 112 immediately. Log in as a household or worker to use the SOS button.' };
  }

  // ---- Greetings / help ----
  if (has(text, [' hi ', ' hello', ' hey', 'namaste', 'namaskara', 'नमस्ते', 'ನಮಸ್ಕಾರ'])) {
    return {
      reply: `Hello${user ? ` ${user.name}` : ''}! I can find workers, show your bookings, explain payments, or raise an SOS. Try "find a plumber in Vidyanagar".`,
    };
  }
  if (has(text, ['what can you do', ' help', 'how to use', 'commands'])) {
    return {
      reply:
        'You can say: "find a cheap electrician near me", "show my bookings", "how does payment work", "what is the PIN", "cancel my booking", or "SOS" in an emergency.',
    };
  }

  // ---- Payments ----
  if (has(text, ['pay', 'payment', 'advance', 'balance', 'refund', 'money', 'paisa', 'पैसा', 'भुगतान', 'ಹಣ', 'ಪಾವತಿ'])) {
    const extra = role === 'household' ? ' Pending balances show a "Pay Balance" button in My Bookings.' : '';
    return {
      reply: `Sahaay uses a demo 40/60 payment: you pay 40% advance while booking and the remaining 60% after the work is completed. If a booking is cancelled or rejected, the advance is marked refunded. No real money is charged in this demo.${extra}`,
      navigate: role === 'household' && has(text, ['balance', 'pay now', 'pending']) ? '/household/bookings' : undefined,
    };
  }

  // ---- Completion PIN ----
  if (has(text, ['pin', 'otp', 'code', 'complete job', 'completion'])) {
    return {
      reply:
        role === 'worker'
          ? 'When the job is done, click "Mark Completed" and enter the 4-digit PIN that the household shows you.'
          : 'Your 4-digit Service Completion PIN is shown on each booking in My Bookings. Share it with the worker only after the work is done.',
      navigate: role === 'household' ? '/household/bookings' : role === 'worker' ? '/worker/dashboard' : undefined,
    };
  }

  // ---- Bookings ----
  if (has(text, ['cancel'])) {
    if (role === 'household') {
      return { reply: 'Opening My Bookings. Pending bookings have a "Cancel Request" button; your advance will be refunded (demo).', navigate: '/household/bookings' };
    }
  }
  if (has(text, ['my booking', 'bookings', 'booking status', 'my order', 'job request', 'jobs', 'requests', 'बुकिंग', 'ಬುಕಿಂಗ್'])) {
    if (role === 'household') return { reply: 'Here are your bookings.', navigate: '/household/bookings' };
    if (role === 'worker') return { reply: 'Here are your job requests.', navigate: '/worker/dashboard' };
    if (role === 'admin') return { reply: 'All bookings and payments are on the Admin Panel.', navigate: '/admin/dashboard' };
    return { reply: 'Please log in to see your bookings.', navigate: '/login' };
  }

  // ---- Worker-specific ----
  if (role === 'worker') {
    if (has(text, ['profile', 'rate', 'skill', 'category', 'service area'])) {
      return { reply: 'Opening your worker profile. You can update category, rate, work type and skill level there.', navigate: '/worker/profile' };
    }
    if (has(text, ['available', 'availability', 'busy', 'offline', 'online'])) {
      return { reply: 'Use the "Toggle" button on your dashboard to switch between Available and Busy.', navigate: '/worker/dashboard' };
    }
  }

  // ---- Admin ----
  if (role === 'admin' && has(text, ['admin', 'dashboard', 'verify', 'approve', 'sos alert', 'users', 'stats'])) {
    return { reply: 'Opening the Admin Panel.', navigate: '/admin/dashboard' };
  }

  // ---- Account ----
  if (has(text, ['register', 'sign up', 'signup', 'create account'])) {
    return user ? { reply: `You are already logged in as ${user.name}.` } : { reply: 'Opening registration.', navigate: '/register' };
  }
  if (has(text, ['login', 'log in', 'sign in'])) {
    return user ? { reply: `You are already logged in as ${user.name}.` } : { reply: 'Opening login.', navigate: '/login' };
  }

  // ---- Find workers ----
  const category = detectCategory(text, categories);
  const wantsWorker = category || has(text, ['find', 'search', 'book', 'need', 'want', 'hire', 'worker', 'chahiye', 'चाहिए', 'ಬೇಕು']);
  if (wantsWorker) {
    if (role && role !== 'household') {
      return { reply: 'Finding and booking workers is available for household accounts.' };
    }
    if (!user) {
      return { reply: 'Please log in as a household to find and book workers.', navigate: '/login' };
    }

    const area = detectArea(text);
    const sort = detectSort(text);
    const workType = detectWorkType(text);
    const skill = detectSkill(text);

    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (area) params.set('q', area);
    if (sort) params.set('sort', sort);
    if (WORK_TYPES.includes(workType)) params.set('workType', workType);
    if (skill) params.set('skill', skill);
    params.set('t', Date.now().toString()); // re-apply filters even if the same search is repeated

    // "Plumbers", but "AC / Appliance Repair workers" / "Elder Care workers"
    const plural = (name) => (/(repair|care|control)$/i.test(name) ? `${name} workers` : `${name}s`);
    const parts = [category ? plural(category) : 'workers'];
    if (skill) parts.unshift(skill.toLowerCase());
    if (workType) parts.push(`(${workType})`);
    if (area) parts.push(`around ${area}`);
    const sortText = sort ? `, sorted by ${SORT_LABELS[sort]}` : '';

    return {
      reply: `Showing verified ${parts.join(' ')}${sortText}. Click "Book Now" on a worker to book.`,
      navigate: `/household/browse?${params.toString()}`,
    };
  }

  return {
    reply: 'Sorry, I did not understand that. Try "find a plumber", "my bookings", "how does payment work" or "SOS".',
  };
};
