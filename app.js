'use strict';
// MERIDIAN INTERNATIONAL — a 24/7 multi-channel AI network that runs entirely in the browser.
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

// ---------------- settings ----------------
const DEF = { key: '', model: '', name: 'Zak', city: 'Kinshasa', station: 'Meridian International' };
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } };
const oldCfg = (() => { try { const o = JSON.parse(localStorage.getItem('zaktv_cfg') || '{}'); return o.key ? { key: o.key } : {}; } catch { return {}; } })();
let CFG = load('meridian_cfg', { ...DEF, ...oldCfg });
let store = load('meridian_store', { coins: 0 });
const saveStore = () => { try { localStorage.setItem('meridian_store', JSON.stringify(store)); } catch {} };

// ---------------- channels & presenters ----------------
const CHANNELS = [
  { id: 'news', name: 'News 24', base: 18400, icon: '📰',
    host: { name: 'Amara Okafor', role: 'senior news anchor', fem: true, skin: '#6b3f22', hair: '#120b07', style: 'bun', top: 'suit', topColor: '#1b2a4e', accent: '#e63946' },
    kinds: ['headlines', 'weather_brief', 'deep_dive', 'headlines', 'viewer_mail', 'deep_dive'],
    style: 'Calm, authoritative, warm international news anchor. Measured and precise. Occasionally uses station idents like "This is Meridian News 24".' },
  { id: 'weather', name: 'Weather World', base: 6200, icon: '🌍',
    host: { name: 'Leo Brandt', role: 'chief meteorologist', fem: false, skin: '#e8b98f', hair: '#5a3a1e', style: 'slick', top: 'suit', topColor: '#3a4450', accent: '#2a9d8f', glasses: true },
    kinds: ['world_tour', 'travel_forecast', 'world_tour', 'weather_talk', 'viewer_mail'],
    style: 'Friendly, nerdy, enthusiastic meteorologist who loves explaining weather. Travels the globe city by city.' },
  { id: 'music', name: 'Music FM', base: 24100, icon: '🎵',
    host: { name: 'DJ Kofi Mensah', role: 'radio DJ', fem: false, skin: '#4a2a16', hair: '#0d0806', style: 'curly', top: 'hoodie', topColor: '#5b1a8c', accent: '#ff2bd6', headphones: true },
    kinds: ['song', 'song', 'dedication', 'song', 'dj_talk'],
    style: 'High-energy, smooth late-night radio DJ. Hypes tracks, gives shout-outs to listeners around the world, rhythmic and fun.' },
  { id: 'cinema', name: 'Cinema', base: 9300, icon: '🎬',
    host: { name: 'Elena Voss', role: 'film presenter and narrator', fem: true, skin: '#c99a72', hair: '#2b1a12', style: 'long', top: 'blouse', topColor: '#141414', accent: '#d4a017' },
    kinds: ['movie', 'trailer', 'movie', 'film_talk'],
    style: 'Elegant, dramatic film presenter and narrator with a velvet voice. Presents original radio movies made by Meridian Studios.' },
  { id: 'talk', name: 'Talk Live', base: 4100, icon: '🎙️',
    host: { name: 'Sam Rivera', role: 'talk show host', fem: false, skin: '#a8744a', hair: '#1a120c', style: 'short', top: 'turtleneck', topColor: '#7a2e0e', accent: '#f77f00' },
    kinds: ['topic', 'caller', 'viewer_mail', 'caller', 'tipjar'],
    style: 'Witty, curious talk-radio host. Big opinions, loves listener calls, funny but kind.' },
];
let CH = CHANNELS[0];
const rotIdx = {};

// ---------------- the world ----------------
const CITIES = [['Kinshasa', -4.32, 15.31], ['Lagos', 6.52, 3.38], ['Nairobi', -1.29, 36.82], ['Cairo', 30.04, 31.24], ['Johannesburg', -26.2, 28.05],
  ['Casablanca', 33.57, -7.59], ['Dakar', 14.69, -17.45], ['Accra', 5.6, -0.19], ['London', 51.51, -0.13], ['Paris', 48.85, 2.35], ['Berlin', 52.52, 13.4],
  ['Madrid', 40.42, -3.7], ['Rome', 41.9, 12.5], ['Istanbul', 41.01, 28.98], ['Moscow', 55.76, 37.62], ['Stockholm', 59.33, 18.07], ['Reykjavik', 64.15, -21.94],
  ['Dubai', 25.2, 55.27], ['Mumbai', 19.08, 72.88], ['Delhi', 28.61, 77.21], ['Bangkok', 13.76, 100.5], ['Singapore', 1.35, 103.82], ['Jakarta', -6.2, 106.85],
  ['Tokyo', 35.68, 139.69], ['Seoul', 37.57, 126.98], ['Beijing', 39.9, 116.4], ['Manila', 14.6, 120.98], ['Sydney', -33.87, 151.21], ['Auckland', -36.85, 174.76],
  ['New York', 40.71, -74.01], ['Los Angeles', 34.05, -118.24], ['Chicago', 41.88, -87.63], ['Toronto', 43.65, -79.38], ['Mexico City', 19.43, -99.13],
  ['Miami', 25.76, -80.19], ['Rio de Janeiro', -22.91, -43.17], ['Buenos Aires', -34.6, -58.38], ['Lima', -12.05, -77.04], ['Anchorage', 61.22, -149.9], ['Honolulu', 21.31, -157.86]]
  .map(([name, lat, lon]) => ({ name, lat, lon }));

const BOTS = [
  ['Aiko_T', 'Osaka', 'anime fan, polite'], ['Mateo.R', 'Buenos Aires', 'football obsessed'], ['Chiamaka', 'Lagos', 'energetic, loves afrobeats'],
  ['Liam_K', 'Dublin', 'dry humour'], ['Priya.S', 'Mumbai', 'curious, asks questions'], ['Jonas', 'Berlin', 'techno head, short messages'],
  ['Fatou', 'Dakar', 'warm, mixes in French'], ['NightOwl_Ray', 'Toronto', 'insomniac, chill'], ['Sofia_M', 'Lisbon', 'romantic, loves movies'],
  ['Kwame', 'Accra', 'proud Ghanaian, jokes a lot'], ['Hana', 'Seoul', 'k-drama fan'], ['Olu_G', 'Kinshasa', 'loves rumba and football'],
  ['Emma.W', 'London', 'news junkie'], ['Carlos', 'Mexico City', 'enthusiastic, CAPS when excited'], ['Yusuf', 'Istanbul', 'foodie'],
  ['Nadia', 'Casablanca', 'fashion and music'], ['Tom_B', 'Sydney', 'surfer, laid back'], ['Ines', 'Paris', 'sarcastic cinephile'],
  ['Raj', 'Singapore', 'tech nerd'], ['Grace', 'Nairobi', 'runner, upbeat'], ['Dmitri', 'Warsaw', 'history buff'], ['Lucia', 'Rome', 'opera lover'],
  ['Ahmed', 'Cairo', 'airline pilot, weather nerd'], ['Mia', 'Stockholm', 'calm, minimal'], ['Jake', 'Chicago', 'blunt sports fan'],
  ['Zanele', 'Johannesburg', 'amapiano lover'], ['Kenji', 'Tokyo', 'night shift worker'], ['Ana_P', 'São Paulo', 'party mood'],
  ['Omar', 'Dubai', 'cars and luxury'], ['Ivy', 'Manila', 'sweet, lots of emojis'], ['Bea', 'Madrid', 'wannabe film critic'],
  ['Noah_J', 'New York', 'fast talker'], ['Elif', 'Ankara', 'student, asks questions'], ['Pierre', 'Montreal', 'bilingual jokes'],
  ['Lola', 'Kingston', 'reggae fan'], ['Sam_W', 'Auckland', 'early riser'], ['Viktor', 'Prague', 'skeptic, fact checks'],
  ['Eleni', 'Athens', 'philosophy student'], ['Grandpa_Joe', 'Cape Town', 'sweet old listener'], ['Zoe', 'Vancouver', 'rain lover'],
].map(([name, city, vibe]) => ({ name, city, vibe, online: false, color: `hsl(${hash(name) % 360} 75% 66%)` }));
const online = () => BOTS.filter(b => b.online);
function reshuffleAudience() { BOTS.forEach(b => (b.online = false)); shuffle(BOTS).slice(0, 16).forEach(b => (b.online = true)); }
reshuffleAudience();

const LINES = {
  any: ['greetings from {mycity} 👋', 'good vibes', 'love this station', 'who else is up late?', 'first time here, this is great', '👏👏', 'lol', 'listening from {mycity}', 'hello world 🌍'],
  news: ['thanks for the update', 'wow', 'following this closely', 'source?', 'important story', 'big news today', 'stay safe everyone', 'Amara is the best anchor'],
  weather: ['raining here in {mycity} 🌧️', 'what about {mycity}??', 'Leo loves his maps 😂', 'need an umbrella today', 'so hot here', 'perfect weather for a walk', 'storm season ⛈️'],
  music: ['🔥🔥🔥', 'this beat!!', 'turn it up', 'who is this artist??', 'vibes from {mycity}', 'play it again', 'dancing in my kitchen', 'added to my playlist', 'Kofi never misses'],
  cinema: ['🍿', 'plot twist!!', 'did not see that coming', 'chills', 'the acting tho', 'more movies like this pls', 'who wrote this??', '10/10'],
  talk: ['facts', 'hot take 😂', 'I disagree lol', 'call me next!', 'so true', 'this is my favourite show', 'Sam is hilarious'],
};
const fill = (s, bot) => s.replace(/\{mycity\}/g, bot ? bot.city : 'here');

// ---------------- animated presenter ----------------
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v + amt));
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function faceSVG(h) {
  const s = h.skin, sd = shade(s, -22), hr = h.hair, tc = h.topColor;
  const hairBack = h.style === 'long' ? `<path d="M50 104 Q46 36 120 30 Q194 36 190 104 L196 206 Q174 222 152 196 L88 196 Q66 222 44 206 Z" fill="${hr}"/>` : '';
  const hairFront = {
    short: `<path d="M56 104 Q50 30 120 28 Q190 30 184 104 Q178 66 150 58 Q122 76 84 62 Q62 72 56 104 Z" fill="${hr}"/>`,
    bun: `<circle cx="120" cy="34" r="22" fill="${hr}"/><path d="M57 104 Q52 40 120 38 Q188 40 183 104 Q176 70 120 62 Q64 70 57 104 Z" fill="${hr}"/>`,
    long: `<path d="M56 112 Q52 36 120 34 Q188 36 184 112 Q178 72 132 64 Q96 70 70 92 Q60 100 56 112 Z" fill="${hr}"/>`,
    slick: `<path d="M56 100 Q54 34 120 30 Q186 34 184 100 Q182 62 142 56 Q100 52 72 74 Q60 84 56 100 Z" fill="${hr}"/>`,
    curly: [...Array(11)].map((_, i) => { const a = Math.PI * (1.05 + i * 0.09); return `<circle cx="${(120 + Math.cos(a) * 60).toFixed(1)}" cy="${(100 + Math.sin(a) * 66).toFixed(1)}" r="17" fill="${hr}"/>`; }).join('') + `<ellipse cx="120" cy="52" rx="52" ry="24" fill="${hr}"/>`,
  }[h.style];
  const body = `<path d="M14 270 Q22 205 120 198 Q218 205 226 270 Z" fill="${tc}"/>` + ({
    suit: `<path d="M98 200 L120 246 L142 200 Z" fill="#f3f3f3"/><path d="M114 206 L126 206 L130 248 L120 262 L110 248 Z" fill="${h.accent}"/><path d="M98 200 L112 262 L84 214 Z M142 200 L128 262 L156 214 Z" fill="${shade(tc, -15)}"/>`,
    hoodie: `<path d="M84 200 Q120 238 156 200" stroke="${shade(tc, -25)}" stroke-width="12" fill="none" stroke-linecap="round"/><line x1="108" y1="222" x2="106" y2="252" stroke="#eee" stroke-width="3"/><line x1="132" y1="222" x2="134" y2="252" stroke="#eee" stroke-width="3"/>`,
    blouse: `<path d="M100 198 L120 234 L140 198 Z" fill="${s}"/><path d="M104 210 Q120 232 136 210" stroke="${h.accent}" stroke-width="2.5" fill="none"/><circle cx="120" cy="228" r="3.5" fill="${h.accent}"/>`,
    turtleneck: `<rect x="100" y="190" width="40" height="22" rx="8" fill="${shade(tc, -18)}"/>`,
  })[h.top];
  const phones = h.headphones ? `<path d="M50 116 Q48 18 120 18 Q192 18 190 116" stroke="${shade(h.accent, -60)}" stroke-width="10" fill="none"/><rect x="38" y="96" width="22" height="38" rx="9" fill="${h.accent}"/><rect x="180" y="96" width="22" height="38" rx="9" fill="${h.accent}"/>` : '';
  const glasses = h.glasses ? `<g stroke="#151515" stroke-width="3" fill="#ffffff10"><circle cx="97" cy="110" r="16"/><circle cx="143" cy="110" r="16"/><path d="M113 108 Q120 103 127 108" fill="none"/></g>` : '';
  const lips = h.fem ? '#8a2b3a' : '#4a1414';
  const lash = (x) => h.fem ? `<path d="M${x - 13} 104 Q${x} 97 ${x + 13} 104" stroke="#111" stroke-width="2.5" fill="none"/>` : '';
  return `<svg viewBox="0 0 240 270" xmlns="http://www.w3.org/2000/svg">${body}
    <rect x="104" y="168" width="32" height="36" rx="10" fill="${sd}"/>
    <g id="head">${hairBack}
      <ellipse cx="57" cy="112" rx="10" ry="16" fill="${sd}"/><ellipse cx="183" cy="112" rx="10" ry="16" fill="${sd}"/>
      <ellipse cx="120" cy="112" rx="62" ry="72" fill="${s}"/>${hairFront}
      <circle cx="86" cy="138" r="11" fill="#ff6b6b" opacity=".14"/><circle cx="154" cy="138" r="11" fill="#ff6b6b" opacity=".14"/>
      <path id="browL" d="M82 92 Q97 83 112 91" stroke="${shade(hr, 10)}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path id="browR" d="M128 91 Q143 83 158 92" stroke="${shade(hr, 10)}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <g id="eyeL"><ellipse cx="97" cy="110" rx="13" ry="9.5" fill="#fff"/><g class="pupil"><circle cx="97" cy="110" r="5.5" fill="#2a1a10"/><circle cx="99" cy="108" r="1.8" fill="#fff"/></g>${lash(97)}</g>
      <g id="eyeR"><ellipse cx="143" cy="110" rx="13" ry="9.5" fill="#fff"/><g class="pupil"><circle cx="143" cy="110" r="5.5" fill="#2a1a10"/><circle cx="145" cy="108" r="1.8" fill="#fff"/></g>${lash(143)}</g>
      ${glasses}
      <path d="M120 116 Q113 134 119 138 Q125 139 127 135" stroke="${shade(s, -45)}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path id="mouth" d="" fill="${lips}" stroke="${shade(lips, -20)}" stroke-width="2" stroke-linejoin="round"/>
      ${phones}
    </g></svg>`;
}
const F = { look: { x: 0, y: 0 }, lookT: { x: 0, y: 0 }, nextLook: 0, blinkAt: 2, mouth: 0, pulse: 0, speaking: false, thinking: false, listening: false, brow: 0, last: 0 };
let els = {};
function mountFace(h) {
  $('faceWrap').innerHTML = faceSVG(h);
  els = { head: $('head'), eyeL: $('eyeL'), eyeR: $('eyeR'), browL: $('browL'), browR: $('browR'), mouth: $('mouth'), pupils: document.querySelectorAll('.pupil') };
}
const mouthPath = (o, s) => { const x = 120, y = 158, w = 21 - o * 3, cy = y - s * 4; return `M${x - w},${cy} Q${x},${y - 2 - o * 4 - s} ${x + w},${cy} Q${x},${y + 3 + o * 22 + s * 5} ${x - w},${cy} Z`; };
function frame(ts) {
  requestAnimationFrame(frame);
  if (!els.head) return;
  const t = ts / 1000, dt = Math.min(0.05, t - F.last); F.last = t;
  if (t > F.nextLook) {
    F.nextLook = t + (F.speaking ? 1.2 + Math.random() * 2 : 1.5 + Math.random() * 3);
    F.lookT = F.thinking ? { x: 0.8, y: -1 } : F.listening ? { x: -0.7, y: 0.2 } : (F.speaking && Math.random() < 0.6) ? { x: 0, y: 0 } : { x: Math.random() * 2 - 1, y: Math.random() * 1.2 - 0.6 };
  }
  F.look.x += (F.lookT.x - F.look.x) * Math.min(1, dt * 10); F.look.y += (F.lookT.y - F.look.y) * Math.min(1, dt * 10);
  if (t > F.blinkAt) { F.blinkAt = t + 2 + Math.random() * 4; F.blinkStart = t; }
  const bp = F.blinkStart ? (t - F.blinkStart) / 0.16 : 2, eyeS = bp < 1 ? Math.abs(1 - 2 * bp) * 0.9 + 0.1 : 1;
  const target = F.speaking ? 0.2 + 0.55 * Math.abs(Math.sin(t * 13 + Math.sin(t * 4) * 2)) + F.pulse * 0.35 : 0;
  F.pulse *= 0.86; F.mouth += (target - F.mouth) * Math.min(1, dt * 22);
  const browT = F.thinking ? 1 : F.speaking ? 0.35 + 0.35 * Math.max(0, Math.sin(t * 2.3)) : F.listening ? 0.4 : 0;
  F.brow += (browT - F.brow) * Math.min(1, dt * 6);
  const groove = song ? Math.sin(t * Math.PI * 2 * (song.bpm / 60)) * 3 : 0;
  const bob = F.speaking ? Math.sin(t * 5) * 1.6 : Math.sin(t * 1.2) * 1.2 + groove;
  const tilt = F.thinking ? -6 : F.listening ? 5 : F.speaking ? Math.sin(t * 1.7) * 3.5 : Math.sin(t * 0.7) * 2 + groove * 0.6;
  els.head.setAttribute('transform', `rotate(${tilt} 120 190) translate(0 ${bob})`);
  for (const [e, cx] of [[els.eyeL, 97], [els.eyeR, 143]]) e.setAttribute('transform', `translate(${cx} 110) scale(1 ${eyeS}) translate(${-cx} -110)`);
  els.pupils.forEach(p => p.setAttribute('transform', `translate(${F.look.x * 5} ${F.look.y * 3})`));
  els.browL.setAttribute('transform', `translate(0 ${-F.brow * 6})`); els.browR.setAttribute('transform', `translate(0 ${-F.brow * (F.thinking ? 9 : 6)})`);
  els.mouth.setAttribute('d', mouthPath(F.mouth, F.speaking ? 0.3 : F.thinking ? -0.2 : 0.8));
}
requestAnimationFrame(frame);

// ---------------- audio: procedural music, jingles, film score ----------------
let AC = null, master, musicBus, analyser, noiseBuf, song = null, score = null, muted = false;
function initAudio() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.8; master.connect(AC.destination);
    analyser = AC.createAnalyser(); analyser.fftSize = 64; analyser.connect(master);
    musicBus = AC.createGain(); musicBus.connect(analyser);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { console.warn('audio', e); AC = null; }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function tone(out, t, f, dur, wave, vol, cutoff, glide) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + dur * 0.6);
  let node = o;
  if (cutoff) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cutoff; o.connect(fl); node = fl; }
  node.connect(g); g.connect(out); env(g, t, Math.min(0.03, dur / 4), vol, dur); o.start(t); o.stop(t + dur + 0.1);
}
function noise(out, t, dur, type, freq, vol) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; s.connect(f); f.connect(g); g.connect(out);
  env(g, t, 0.003, vol, dur); s.start(t); s.stop(t + dur + 0.05);
}
const kick = (o, t) => { const osc = AC.createOscillator(), g = AC.createGain(); osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(42, t + 0.12); osc.connect(g); g.connect(o); env(g, t, 0.003, 0.9, 0.28); osc.start(t); osc.stop(t + 0.35); };
const snare = (o, t) => { noise(o, t, 0.16, 'bandpass', 1900, 0.45); tone(o, t, 190, 0.08, 'triangle', 0.2); };
const hat = (o, t, open) => noise(o, t, open ? 0.2 : 0.045, 'highpass', 7500, open ? 0.13 : 0.16);
const shaker = (o, t) => noise(o, t, 0.05, 'highpass', 9000, 0.07);

const GENRES = {
  afrobeats: { bpm: [100, 110], scale: 'minor', kick: [0, 7, 10], snare: [4, 12], hats: 'shaker16', bass: [0, 3, 6, 8, 11], bassWave: 'sine', chordWave: 'triangle', lead: 'triangle', swing: 0.08 },
  amapiano: { bpm: [110, 114], scale: 'minor', kick: [0, 8], snare: [6, 14], hats: 'shaker16', bass: [0, 3, 6, 10, 13], bassWave: 'sine', glide: 0.6, chordWave: 'sine', lead: 'sine', swing: 0.05 },
  house: { bpm: [120, 126], scale: 'minor', kick: [0, 4, 8, 12], snare: [4, 12], hats: 'offbeat', bass: [2, 6, 10, 14], bassWave: 'sawtooth', chordWave: 'sawtooth', lead: 'square', swing: 0 },
  lofi: { bpm: [72, 86], scale: 'major', kick: [0, 7, 10], snare: [4, 12], hats: 'eighths', bass: [0, 8], bassWave: 'sine', chordWave: 'sine', lead: 'triangle', swing: 0.16, lowpass: 1600, sevenths: true },
  pop: { bpm: [104, 118], scale: 'major', kick: [0, 8, 10], snare: [4, 12], hats: 'eighths', bass: [0, 6, 8, 14], bassWave: 'triangle', chordWave: 'triangle', lead: 'square', swing: 0 },
  jazz: { bpm: [88, 104], scale: 'major', kick: [], snare: [], hats: 'ride', bass: [0, 4, 8, 12], walking: true, bassWave: 'triangle', chordWave: 'sine', lead: 'triangle', swing: 0.2, sevenths: true },
  reggae: { bpm: [70, 80], scale: 'major', kick: [8], snare: [8], hats: 'eighths', bass: [0, 3, 6, 10], bassWave: 'sine', chordWave: 'square', skank: true, lead: 'triangle', swing: 0.1, lowpass: 2500 },
  synthwave: { bpm: [96, 110], scale: 'minor', kick: [0, 4, 8, 12], snare: [4, 12], hats: 'eighths', bass: [0, 2, 4, 6, 8, 10, 12, 14], bassWave: 'sawtooth', chordWave: 'sawtooth', lead: 'square', arp: true, swing: 0, lowpass: 3000 },
  score: { bpm: [60, 70], scale: 'minor', kick: [], snare: [], hats: null, bass: [0], bassWave: 'sine', chordWave: 'sine', lead: null, swing: 0, lowpass: 1200, pad: true },
};
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
const PROGS = [[0, 5, 3, 4], [0, 3, 4, 3], [5, 3, 0, 4], [0, 4, 5, 3], [1, 4, 0, 0], [0, 6, 5, 4]];
function seeded(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

function playMusic({ genre = 'pop', bpm, seconds = 45, seed = Date.now(), volume = 1 }) {
  if (!AC) return { done: sleep(seconds * 1000), stop() {}, bpm: 100 };
  const G = GENRES[genre] || GENRES.pop, R = seeded(seed);
  bpm = bpm || Math.round(G.bpm[0] + R() * (G.bpm[1] - G.bpm[0]));
  const out = AC.createGain(); out.gain.setValueAtTime(0.0001, AC.currentTime); out.gain.exponentialRampToValueAtTime(0.55 * volume, AC.currentTime + 1.2);
  const dest = AC.createGain(); dest.connect(out);
  if (G.lowpass) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = G.lowpass; out.connect(f); f.connect(musicBus); } else out.connect(musicBus);
  const delay = AC.createDelay(); delay.delayTime.value = (60 / bpm) * 0.75; const fb = AC.createGain(); fb.gain.value = 0.3;
  const leadBus = AC.createGain(); leadBus.connect(dest); leadBus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(dest);
  const root = 45 + Math.floor(R() * 10), scale = SCALES[G.scale], prog = PROGS[Math.floor(R() * PROGS.length)];
  const deg = (d, oct = 0) => root + scale[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
  const motif = [...Array(32)].map(() => (R() < 0.35 ? Math.floor(R() * 5) : null));
  const pent = [0, 1, 2, 4, 5];
  const step = 60 / bpm / 4, total = Math.floor(seconds / step);
  let i = 0, next = AC.currentTime + 0.15, stopped = false, timer, resolveDone;
  const done = new Promise(r => (resolveDone = r));
  function schedule() {
    while (!stopped && next < AC.currentTime + 0.12) {
      if (i >= total) { finish(); return; }
      const s = i % 16, bar = Math.floor(i / 16), chordDeg = prog[bar % 4];
      const t = next + (s % 2 ? G.swing * step : 0);
      if (G.kick.includes(s)) kick(dest, t);
      if (G.snare.includes(s)) snare(dest, t);
      if (G.hats === 'shaker16') shaker(dest, t); else if (G.hats === 'eighths' && s % 2 === 0) hat(dest, t); else if (G.hats === 'offbeat' && s % 4 === 2) hat(dest, t, true); else if (G.hats === 'ride' && s % 4 !== 1) hat(dest, t, s % 4 === 0);
      if (G.bass.includes(s)) {
        const n = G.walking ? deg(chordDeg + [0, 2, 4, 5][(s / 4) | 0], -1) : deg(chordDeg + (s === 10 ? 4 : 0), -1);
        tone(dest, t, mtof(n), G.walking ? step * 3.5 : step * (G.pad ? 15 : 1.8), G.bassWave, G.pad ? 0.18 : 0.32, 700, G.glide);
      }
      const chordNotes = [0, 2, 4].concat(G.sevenths ? [6] : []).map(x => deg(chordDeg + x, 1));
      if (s === 0 && !G.skank) chordNotes.forEach(n => tone(dest, t, mtof(n), step * (G.pad ? 16 : 7), G.chordWave, G.pad ? 0.06 : 0.045, G.chordWave === 'sawtooth' ? 1800 : 3000));
      if (G.skank && s % 4 === 2) chordNotes.forEach(n => tone(dest, t, mtof(n), step * 0.8, 'square', 0.035, 2200));
      if (G.lead) {
        if (G.arp && s % 2 === 0) tone(leadBus, t, mtof(chordNotes[(s / 2) % chordNotes.length] + 12), step * 1.5, 'square', 0.03, 2600);
        const m = motif[i % 32];
        if (!G.arp && m !== null && bar % 8 >= 2) tone(leadBus, t, mtof(root + 24 + scale[pent[m]] + (bar % 4 === 3 ? 2 : 0)), step * 2.2, G.lead, 0.05, 3500);
      }
      next += step; i++;
    }
    timer = setTimeout(schedule, 25);
  }
  function finish() {
    if (stopped) return; stopped = true; clearTimeout(timer);
    const now = AC.currentTime; out.gain.cancelScheduledValues(now); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), now); out.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    setTimeout(() => { try { out.disconnect(); } catch {} resolveDone(); }, 1300);
  }
  schedule();
  return { done, stop: finish, bpm, genre };
}
function jingle() {
  if (!AC || muted) return sleep(400);
  const t = AC.currentTime + 0.05, base = 60 + (hash(CH.id) % 5);
  [0, 4, 7, 12].forEach((d, k) => tone(musicBus, t + k * 0.12, mtof(base + d), 0.5, 'triangle', 0.12, 4000));
  [0, 4, 7].forEach(d => tone(musicBus, t + 0.5, mtof(base + 12 + d), 1.2, 'sine', 0.06));
  return sleep(1500);
}

// ---------------- voices ----------------
let VOICES = [];
function loadVoices() { if (window.speechSynthesis) VOICES = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); }
if (window.speechSynthesis) { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }
const FEM = /female|samantha|victoria|karen|moira|tessa|fiona|serena|zira|aria|jenny|libby|sonia|natasha|susan|hazel|google us english/i;
const MALE = /\bmale|daniel|alex|fred|oliver|arthur|aaron|guy|ryan|george|thomas|rishi|david|mark/i;
function voiceFor(who) {
  const isHost = who === 'host', h = CH.host, key = isHost ? h.name : who, hv = hash(key);
  const fem = isHost ? h.fem : hv % 2 === 0;
  const pool = VOICES.filter(v => fem ? FEM.test(v.name) && !/\bmale/i.test(v.name) : MALE.test(v.name) && !/female/i.test(v.name));
  const list = pool.length ? pool : VOICES;
  return { voice: list.length ? list[hv % list.length] : null, pitch: isHost ? (fem ? 1.05 : 0.92) : 0.8 + (hv % 50) / 100, rate: isHost ? 1.02 : 0.95 + (hv % 15) / 100 };
}
let run = 0; // bumps whenever something must cut the current playback
function speakLine(text, who, token) {
  return new Promise(resolve => {
    const isHost = who === 'host';
    const done = () => { if (isHost) F.speaking = false; resolve(); };
    if (token !== run) return resolve();
    F.listening = !isHost;
    if (muted || !window.speechSynthesis) { if (isHost) F.speaking = true; setTimeout(done, Math.max(1200, text.split(/\s+/).length / 2.6 * 1000)); return; }
    const parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text], vo = voiceFor(who); let i = 0;
    const next = () => {
      if (token !== run || i >= parts.length || muted) return done();
      const u = new SpeechSynthesisUtterance(parts[i++].trim());
      if (vo.voice) u.voice = vo.voice; u.lang = 'en-US'; u.pitch = vo.pitch; u.rate = vo.rate;
      u.onstart = () => { if (isHost && token === run) F.speaking = true; };
      u.onboundary = () => { if (isHost) F.pulse = 1; };
      u.onend = next; u.onerror = next;
      speechSynthesis.speak(u);
    };
    next();
  });
}
function cutAll() {
  run++;
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (song) { song.stop(); song = null; }
  if (score) { score.stop(); score = null; }
  F.speaking = false; F.listening = false;
}

// ---------------- chat ----------------
const chat = [];
function addChat(m) {
  chat.push(m); if (chat.length > 150) chat.shift();
  const box = $('chat'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const d = document.createElement('div');
  if (m.system) { d.className = 'msg sys'; d.textContent = m.text; }
  else {
    d.className = 'msg' + (m.me ? ' me' : '') + (m.tip ? ' tip' : '');
    d.innerHTML = (m.tip ? `<span class="tipb">🪙 ${m.tip}</span>` : '') + `<span class="n" style="color:${m.me ? 'var(--accent2)' : m.color}">${esc(m.from)}</span><span class="loc">${esc(m.city || '')}</span>${esc(m.text)}`;
  }
  box.appendChild(d);
  while (box.children.length > 180) box.firstChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
}
function botSay(bot, text) {
  if (!bot || !bot.online) return;
  const m = { from: bot.name, city: bot.city, color: bot.color, text };
  if (Math.random() < 0.05) { m.tip = Math.round(rand(5, 120)); store.coins += m.tip; saveStore(); }
  addChat(m); stats();
}
const recentChat = (n = 12) => chat.slice(-n).filter(m => !m.system).map(m => `${m.from} (${m.city || '?'}): ${m.text}`).join('\n') || '(chat is quiet)';
let botTimers = [];
function scheduleBots(lines, windowMs) {
  botTimers.forEach(clearTimeout); botTimers = [];
  (lines || []).slice(0, 10).forEach(l => {
    const bot = BOTS.find(b => b.name === l.name && b.online) || pick(online());
    const t = setTimeout(() => { botTimers = botTimers.filter(x => x !== t); botSay(bot, String(l.text).slice(0, 160)); }, rand(1000, Math.max(2000, windowMs)));
    botTimers.push(t);
  });
}
const templateBots = (n = 6) => Array.from({ length: n }, () => { const b = pick(online()); return { name: b.name, text: fill(pick(Math.random() < 0.6 ? LINES[CH.id] : LINES.any), b) }; });
let viewerCount = 0;
function stats() { $('viewers').textContent = viewerCount.toLocaleString(); $('coins').textContent = store.coins.toLocaleString(); }
function startAmbient() {
  setInterval(() => { if (botTimers.length && Math.random() < 0.6) return; if (Math.random() < 0.4) { const b = pick(online()); botSay(b, fill(pick(Math.random() < 0.6 ? LINES[CH.id] : LINES.any), b)); } }, 3000);
  setInterval(() => {
    viewerCount = Math.max(50, Math.round(viewerCount + (CH.base - viewerCount) * 0.05 + rand(-60, 70) * CH.base / 10000)); stats();
    if (Math.random() < 0.15) { const on = online(), b = pick(BOTS.filter(x => !x.online)); if (b) { b.online = true; if (on.length > 18) pick(on).online = false; if (Math.random() < 0.5) addChat({ system: true, text: `${b.name} from ${b.city} joined` }); } }
  }, 4000);
  const tickClock = () => { const s = new Date().toISOString().slice(11, 16) + ' UTC'; $('tickClock').textContent = s; $('clock').textContent = s; };
  tickClock(); setInterval(tickClock, 1000);
}

// ---------------- data: weather & news ----------------
const WMO = c => c === 0 ? ['☀️', 'clear skies'] : c <= 2 ? ['⛅', 'partly cloudy'] : c === 3 ? ['☁️', 'overcast'] : c <= 48 ? ['🌫️', 'fog']
  : c <= 57 ? ['🌦️', 'drizzle'] : c <= 67 ? ['🌧️', 'rain'] : c <= 77 ? ['❄️', 'snow'] : c <= 82 ? ['🌦️', 'showers'] : c <= 86 ? ['🌨️', 'snow showers'] : ['⛈️', 'thunderstorms'];
async function getWeather(n) {
  const cs = shuffle(CITIES).slice(0, n);
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${cs.map(c => c.lat)}&longitude=${cs.map(c => c.lon)}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`;
    let j = await (await fetch(u)).json(); if (!Array.isArray(j)) j = [j];
    return j.map((x, i) => { const [icon, desc] = WMO(x.current.weather_code); return { city: cs[i].name, temp: Math.round(x.current.temperature_2m), wind: Math.round(x.current.wind_speed_10m), icon, desc,
      max: Math.round(x.daily.temperature_2m_max[0]), min: Math.round(x.daily.temperature_2m_min[0]), rain: x.daily.precipitation_probability_max[0] ?? 0, local: (x.current.time || '').slice(11, 16) }; });
  } catch (e) { console.warn('weather', e); return null; }
}
const FEEDS = ['https://feeds.bbci.co.uk/news/world/rss.xml', 'https://www.aljazeera.com/xml/rss/all.xml', 'https://feeds.npr.org/1004/rss.xml'];
let newsCache = { at: 0, items: [] }, newsLoading = null;
const usedNews = new Set();
function getNews() {
  if (newsCache.items.length && Date.now() - newsCache.at < 15 * 60e3) return Promise.resolve(newsCache.items);
  if (newsLoading) return newsLoading;
  newsLoading = (async () => {
    const lists = await Promise.all(FEEDS.map(f => fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(f)).then(r => r.json()).then(j => (j.items || []).map(i => i.title).filter(Boolean)).catch(() => [])));
    let items = [];
    for (let k = 0; k < 15; k++) lists.forEach(l => l[k] && items.push(l[k])); // interleave sources
    if (!items.length) try {
      const ids = (await (await fetch('https://hacker-news.firebaseio.com/v0/topstories.json')).json()).slice(0, 15);
      items = (await Promise.all(ids.map(id => fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then(r => r.json()).catch(() => null)))).filter(Boolean).map(i => i.title);
    } catch {}
    if (items.length) { newsCache = { at: Date.now(), items }; $('tickerInner').textContent = items.slice(0, 14).join('   •   '); }
    newsLoading = null;
    return newsCache.items;
  })();
  return newsLoading;
}
function freshHeadlines(n) {
  let f = newsCache.items.filter(h => !usedNews.has(h)); if (f.length < n) { usedNews.clear(); f = newsCache.items; }
  const out = f.slice(0, n); out.forEach(h => usedNews.add(h)); return out;
}

// ---------------- AI brain: Groq (free, gsk_) or Anthropic (sk-ant-) ----------------
const isGroq = () => CFG.key.startsWith('gsk_');
const GROQ_MODELS = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
let groqModel = 0, aiCooldownUntil = 0;
async function callGroq(system, user, maxTokens) {
  for (let tries = 0; tries < GROQ_MODELS.length; tries++) {
    const model = CFG.model || GROQ_MODELS[groqModel];
    const body = { model, max_tokens: maxTokens + 600, temperature: 0.95, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
    if (model.includes('gpt-oss')) body.reasoning_effort = 'low';
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + CFG.key }, body: JSON.stringify(body) });
    if (r.ok) return (await r.json()).choices[0].message.content || '';
    console.warn('Groq', r.status, await r.text());
    if (r.status === 401) { addChat({ system: true, text: '⚠️ AI key rejected — check ⚙️ settings' }); return ''; }
    if (r.status === 429) { aiCooldownUntil = Date.now() + 45e3; return ''; }
    if (CFG.model) return '';
    groqModel = (groqModel + 1) % GROQ_MODELS.length;
  }
  return '';
}
async function callAnthropic(system, user, maxTokens) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': CFG.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: CFG.model || 'claude-haiku-5-5', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }) });
  if (!r.ok) { console.warn('Claude', r.status, await r.text()); if (r.status === 401) addChat({ system: true, text: '⚠️ AI key rejected — check ⚙️ settings' }); return ''; }
  return (await r.json()).content.filter(c => c.type === 'text').map(c => c.text).join('');
}
function systemPrompt(ch) {
  const now = new Date();
  return `You are ${ch.host.name}, ${ch.host.role} at ${CFG.station}, a global English-language radio and television network broadcasting live 24 hours a day to millions of listeners in more than 150 countries. Right now you are live on air on the channel "${ch.name}". Today is ${now.toUTCString().slice(0, 16)}, ${now.toISOString().slice(11, 16)} UTC.
This is a real live broadcast. Stay completely in character as a professional broadcaster at all times. Never say or hint that you are an AI, a model, a simulation, a game or a script.
Your presenting style: ${ch.style}
Your lines are spoken aloud by text-to-speech: no emojis, no markdown, no stage directions, no sound-effect descriptions in the spoken text.
The network's other channels: ${CHANNELS.filter(c => c !== ch).map(c => c.name).join(', ')}. You may tease them now and then.
Listeners in the live chat (name, city, personality):
${online().map(b => `${b.name}, ${b.city}, ${b.vibe}`).join('\n')}
Reply with ONLY one JSON object, nothing before or after it:
{"title": "short on-screen segment title", "lines": [{"who": "host", "text": "..."}], "bots": [{"name": "listener name from the list", "text": "short chat message"}], "next": "one of: ${[...new Set(ch.kinds)].join(', ')}"}
"lines" is what is heard on air, in order; "who" is "host" for you, or another person's name (a correspondent, caller, guest or film character) who will be voiced separately.
"bots" are 5-9 live-chat messages: short, casual, typed like real chat (lowercase, slang, emojis OK), matching each listener's personality and reacting to the segment. The audience is spread around the world.
"next" is the segment you, as the presenter, want to do next.`;
}
async function askAI(user, maxTokens = 900) {
  if (!CFG.key || Date.now() < aiCooldownUntil) return null;
  try {
    const sys = systemPrompt(CH);
    const text = isGroq() ? await callGroq(sys, user, maxTokens) : await callAnthropic(sys, user, maxTokens);
    if (!text) return null;
    const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const lines = (Array.isArray(j.lines) ? j.lines : j.host ? [{ who: 'host', text: j.host }] : []).filter(l => l && l.text)
      .map(l => ({ who: !l.who || /^(host|you|presenter|narrator)$/i.test(l.who) || l.who === CH.host.name ? 'host' : String(l.who).slice(0, 40), text: String(l.text) }));
    if (!lines.length) return null;
    return { ...j, lines, bots: Array.isArray(j.bots) ? j.bots.filter(b => b && b.text) : [] };
  } catch (e) { console.warn('AI', e); return null; }
}

// ---------------- segments ----------------
const ARTIST_A = ['Midnight', 'Neon', 'Golden', 'Velvet', 'Lagos', 'Silver', 'Crystal', 'Electric', 'Ocean', 'Kinshasa', 'Desert', 'Lunar'];
const ARTIST_B = ['Echo', 'Collective', 'Avenue', 'Kings', 'Rivers', 'Club', 'Wave', 'Sisters', 'Theory', 'Express', 'Garden', 'Signal'];
const SONG_W = ['Lights', 'Tonight', 'Higher', 'Fever', 'Paradise', 'Gravity', 'Sunrise', 'Wild Hearts', 'Over You', 'Run Away', 'Afterglow', 'City of Gold', 'Slow Motion', 'Moonlight'];
const GENRE_LIST = ['afrobeats', 'amapiano', 'house', 'lofi', 'pop', 'jazz', 'reggae', 'synthwave'];
const TOPICS = ['Is breakfast really the most important meal?', 'The best city in the world to live in', 'Would you go to Mars?', 'Pineapple on pizza', 'The perfect weekend', 'Should homework be banned?', 'The greatest invention ever', 'Cats or dogs', 'Would you rather be rich or famous?', 'The best footballer of all time', 'Morning person or night owl?', 'Is social media making us happier?'];
const FILM_GENRES = ['thriller', 'sci-fi', 'romantic comedy', 'mystery', 'adventure', 'heist', 'ghost story', 'space drama'];
const CANNED_FILMS = [
  { title: 'The Last Train to Lisbon', logline: 'Two strangers, one ticket, and a secret in a red envelope.', lines: [
    { who: 'host', text: 'Lisbon, midnight. The last train hisses at platform nine, and two strangers reach for the same seat.' },
    { who: 'Clara', text: 'Excuse me, I believe that seat is mine. Window, carriage four.' },
    { who: 'Marco', text: 'Funny. My ticket says the same thing. Same seat, same carriage, same night.' },
    { who: 'host', text: 'Clara opens her bag. Inside, a red envelope she has never seen before, with Marco’s name written across it.' },
    { who: 'Clara', text: 'This has your name on it. How is that possible?' },
    { who: 'Marco', text: 'Because I wrote it. Ten years ago. I told myself I would give it to whoever sat in this seat.' },
    { who: 'host', text: 'The train rolls into the dark. Inside the envelope, a single line: it was always going to be you.' },
    { who: 'Clara', text: 'Then I suppose we have a long journey ahead of us.' },
    { who: 'host', text: 'The Last Train to Lisbon. A Meridian Studios original.' }] },
  { title: 'Signal From Europa', logline: 'A lonely station hears a voice that should not exist.', lines: [
    { who: 'host', text: 'Year twenty eighty-one. Research station Halcyon, orbiting Jupiter’s moon Europa. One crew member left awake.' },
    { who: 'Commander Reyes', text: 'Halcyon log, day four hundred. Still nothing from Earth. Just me and the ice.' },
    { who: 'host', text: 'Then the radio crackles. A voice, faint, from beneath the frozen ocean.' },
    { who: 'The Voice', text: 'Reyes. You have been listening for so long. We have been listening too.' },
    { who: 'Commander Reyes', text: 'Who is this? Identify yourself. This channel is restricted.' },
    { who: 'The Voice', text: 'We are the ocean. Come down, Commander. There is so much to show you.' },
    { who: 'host', text: 'Reyes stares at the airlock. Then at the blinking red light. Then she reaches for her helmet.' },
    { who: 'host', text: 'Signal From Europa. A Meridian Studios original.' }] },
];
const lineSet = (...texts) => texts.filter(Boolean).map(t => ({ who: 'host', text: t }));

async function buildSegment(kind, extra = {}) {
  const ch = CH, chatCtx = `\n\nRecent live chat:\n${recentChat()}`, me = `${CFG.name} from ${CFG.city}`;
  let prompt, fb, card = null, maxTokens = 900, after = null;
  switch (kind) {
    case 'headlines': {
      await getNews(); const h = freshHeadlines(3); if (!h.length) return buildSegment('weather_brief');
      card = { kind: 'news', items: h };
      prompt = `Read a news bulletin from these real headlines (one or two sentences each, in your own words). Use ONLY the facts in the headlines: no invented numbers, names, quotes or details.\n- ${h.join('\n- ')}` + chatCtx;
      fb = { title: 'World Headlines', lines: lineSet(`This is ${ch.name} on ${CFG.station}. The headlines this hour.`, ...h.map(x => x + '.'), 'More on those stories as they develop.') };
      break; }
    case 'deep_dive': {
      await getNews(); const [h] = freshHeadlines(1); if (!h) return buildSegment('weather_brief');
      card = { kind: 'news', items: [h], label: 'In focus' };
      prompt = `Go in depth on this real headline: "${h}". Introduce it, then hand over live to a correspondent (invent a believable name, reporting from the region concerned) for a short report, then thank them. 5-7 lines. Use ONLY what the headline says: no invented numbers, quotes, officials or specifics; the correspondent can explain general background and what to watch for.` + chatCtx;
      fb = { title: 'In Focus', lines: lineSet(`Now to one of the biggest stories we're following today: ${h}.`, 'We will bring you more details as soon as they are confirmed. Stay with us.') };
      maxTokens = 1100; break; }
    case 'weather_brief': case 'world_tour': case 'travel_forecast': {
      const n = kind === 'world_tour' ? 6 : kind === 'travel_forecast' ? 2 : 4;
      const w = await getWeather(n); if (!w) return buildSegment('viewer_mail');
      card = { kind: 'weather', items: w };
      const data = w.map(x => `${x.city} (local time ${x.local}): ${x.temp}°C now, ${x.desc}, high ${x.max} low ${x.min}, ${x.rain}% chance of rain, wind ${x.wind} km/h`).join('\n');
      prompt = (kind === 'travel_forecast' ? `Do a travel forecast for someone flying from ${w[0].city} to ${w[1].city}: conditions at both ends and what to pack.` : kind === 'world_tour' ? 'Do a lively world weather tour, city by city, mentioning local time where fun.' : 'Do a quick world weather brief.') + `\nLive data:\n${data}` + chatCtx;
      fb = { title: kind === 'travel_forecast' ? 'Travel Forecast' : 'World Weather', lines: lineSet(`Let's take a look at the weather around the world.`, ...w.map(x => `In ${x.city}, it's ${x.temp} degrees with ${x.desc}, heading for a high of ${x.max}.`), `That's the weather on ${CFG.station}.`) };
      break; }
    case 'weather_talk': {
      const topic = pick(['why thunderstorms happen in the tropics every afternoon', 'how a hurricane forms', 'why the sky is blue', 'what jet streams are and why pilots love them', 'how fog forms', 'why deserts get cold at night', 'how snowflakes form']);
      prompt = `Explain to listeners, in a fun and simple way, ${topic}. 4-5 lines, maybe answer a listener question from chat.` + chatCtx;
      fb = { title: 'Weather Explained', lines: lineSet(`Here's a question I love: ${topic}.`, 'It all comes down to heat, water and air moving around our planet. Keep your questions coming in the chat!') };
      break; }
    case 'viewer_mail': {
      prompt = `Read out and react to two or three messages from the live chat below, naming the listener and their city. 3-5 lines.` + chatCtx;
      const ms = chat.slice(-20).filter(m => !m.system).slice(-3);
      fb = { title: 'Your Messages', lines: lineSet(`Let's check in with you, our listeners around the world.`, ...ms.map(m => `${m.from} in ${m.city || 'the chat'} says: ${m.text}.`), 'Thank you for listening, wherever you are.') };
      break; }
    case 'song': case 'dedication': {
      const genre = pick(GENRE_LIST);
      prompt = (kind === 'dedication' ? 'Read out one or two song requests or dedications from listeners in the chat, then introduce the next track for them.' : 'Introduce the next track like a real DJ: 2-3 short hype lines.')
        + ` The track is an original ${genre} song: invent the artist and title. Add a "song" field to your JSON: {"title": "...", "artist": "...", "genre": "${genre}"}.` + chatCtx;
      const s = { title: pick(SONG_W), artist: `${pick(ARTIST_A)} ${pick(ARTIST_B)}`, genre };
      fb = { title: kind === 'dedication' ? 'Dedications' : 'Coming Up', song: s, lines: lineSet(kind === 'dedication' ? `This one goes out to everyone listening in ${pick(online()).city}!` : `You're locked in to ${ch.name}.`, `Here's ${s.artist} with ${s.title}. Turn it up!`) };
      after = 'song'; break; }
    case 'dj_talk': {
      prompt = 'Chat with listeners between songs: shout out a few cities and names from the chat, tease what is coming up. 3-4 lines.' + chatCtx;
      fb = { title: 'Shout Outs', lines: lineSet(`Big love to everyone tuned in, from ${online().slice(0, 3).map(b => b.city).join(', ')} and beyond.`, 'Keep those requests coming, more music after this.') };
      break; }
    case 'movie': {
      const g = pick(FILM_GENRES);
      prompt = `Present tonight's original Meridian Studios radio movie. Genre: ${g}. Invent a title and story. Start with a one-line introduction, then perform the whole short film as a radio drama: you narrate ("host") and 2-3 characters speak (use their names in "who"). 12-18 lines, with a clear beginning, twist and ending, then sign off with the title. Add "logline": "one-sentence tagline" to the JSON.` + chatCtx;
      const f = pick(CANNED_FILMS);
      fb = { title: f.title, logline: f.logline, lines: [{ who: 'host', text: `Welcome to ${ch.name}. Tonight's feature: ${f.title}.` }, ...f.lines] };
      maxTokens = 1800; after = 'film'; break; }
    case 'trailer': {
      const g = pick(FILM_GENRES);
      prompt = `Perform a dramatic trailer for an upcoming original ${g} film "coming soon to ${ch.name}". Invent the title. 5-7 lines: you as the trailer narrator plus 1-2 characters. Add "logline" to the JSON.` + chatCtx;
      fb = { title: 'Coming Soon', logline: 'A new Meridian Studios original.', lines: lineSet('In a world where nothing is what it seems, one choice changes everything.', 'Coming soon, only on Meridian Cinema.') };
      after = 'film'; break; }
    case 'film_talk': {
      prompt = 'Talk with listeners about the films you have been showing and what they thought, using the chat. 3-5 lines.' + chatCtx;
      fb = { title: 'Film Club', lines: lineSet('What a feature that was. The chat has been lighting up with your reviews.', 'Stay with us, another original film starts very soon.') };
      break; }
    case 'topic': {
      const t = pick(TOPICS);
      prompt = `Open today's talk topic: "${t}". Give your funny, opinionated take in 3-5 lines and ask listeners to weigh in.` + chatCtx;
      fb = { title: t, lines: lineSet(`Today's big question: ${t}`, 'I have strong opinions, and I know you do too. Get in the chat, or call the studio!') };
      break; }
    case 'caller': {
      const b = pick(online());
      prompt = `Take a live phone call from a listener: ${b.name} calling from ${b.city} (personality: ${b.vibe}). Write the call as 5-8 lines alternating between you ("host") and the caller ("${b.name}"), about something they care about or the current topic.` + chatCtx;
      fb = { title: `Caller from ${b.city}`, lines: [{ who: 'host', text: `We've got ${b.name} on the line from ${b.city}. Go ahead, you're on the air!` }, { who: b.name, text: `Hi! Long time listener. Just wanted to say greetings from ${b.city}, everybody!` }, { who: 'host', text: 'Love it. Thanks for calling!' }] };
      break; }
    case 'tipjar': {
      prompt = `Thank the listeners who sent tips (coins) recently, total ${store.coins} coins so far. Be funny about what the station will spend it on. 2-4 lines.` + chatCtx;
      fb = { title: 'Thank You', lines: lineSet(`A huge thank you for the tips, we're at ${store.coins} coins.`, 'The coffee machine in the studio thanks you personally.') };
      break; }
    case 'user_msg': {
      prompt = `A listener, ${me}, just wrote in the chat: "${extra.text}". Read it out on air and respond naturally, like a presenter reacting to a listener message. 1-3 lines.` + chatCtx;
      fb = { title: 'Listener Message', lines: lineSet(`${CFG.name} in ${CFG.city} writes: ${extra.text}.`, `Thanks for listening, ${CFG.name}!`) };
      break; }
    case 'call_start': {
      prompt = `A listener, ${me}, is calling the studio live. Put them on air: greet them warmly and invite them to speak. 1-2 lines, host only.`;
      fb = { title: `📞 Caller from ${CFG.city}`, lines: lineSet(`We have a caller on the line from ${CFG.city}. ${CFG.name}, you're live on ${CFG.station}, go ahead!`) };
      break; }
    case 'call_say': {
      prompt = `You are live on air on the phone with ${me}. Call so far:\n${callLog.slice(-10).join('\n')}\nThey just said: "${extra.text}". Respond naturally, 1-3 lines, host only, and leave room for them to reply.`;
      fb = { title: '📞 On the line', lines: lineSet(pick([`Ha, I hear you, ${CFG.name}! Tell me more.`, `That's a great point. What else is on your mind?`, `Okay, I love that. Keep going!`])) };
      break; }
    case 'call_end': default: {
      kind = 'call_end';
      prompt = `${me} just hung up. Thank them and get back to the programme. 1-2 lines, host only.`;
      fb = { title: 'Back to the show', lines: lineSet(`Thanks for calling, ${CFG.name}! Alright, back to the programme.`) };
      break; }
  }
  if (ch === CH) F.thinking = true;
  const ai = await askAI(prompt, maxTokens);
  const r = ai || { ...fb, bots: templateBots() };
  if (kind === 'song' || kind === 'dedication') { r.song = { ...fb.song, ...(r.song || {}) }; if (!GENRES[r.song.genre]) r.song.genre = fb.song.genre; }
  if (after === 'film') card = { kind: 'film', title: r.title || fb.title, logline: r.logline || fb.logline };
  if (kind === 'call_say') callLog.push(...r.lines.map(l => `${ch.host.name}: ${l.text}`));
  return { ch: ch.id, kind, title: r.title || fb.title, lines: r.lines, card, bots: r.bots, song: r.song, after, next: ch.kinds.includes(r.next) ? r.next : null };
}

// ---------------- playback ----------------
function renderCard(c) {
  const el = $('card');
  if (!c) { el.innerHTML = ''; return; }
  if (c.kind === 'weather') el.innerHTML = `<div class="panel"><div class="cardh">Live weather</div><div class="wgrid">${c.items.map(w => `<div class="wcity"><div class="i">${w.icon}</div><div class="t">${w.temp}°</div><div class="c">${esc(w.city)}</div><div class="d">${esc(w.desc)} · ${w.min}°/${w.max}° · 💧${w.rain}% · 🕒${esc(w.local)}</div></div>`).join('')}</div></div>`;
  else if (c.kind === 'news') el.innerHTML = `<div class="panel news"><div class="cardh">${esc(c.label || 'Headlines')}</div><ul>${c.items.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>`;
  else if (c.kind === 'song') { el.innerHTML = `<div class="panel np"><div class="cardh">Now playing</div><div class="song">${esc(c.title)}</div><div class="artist">${esc(c.artist)} · ${esc(c.genre)}</div><canvas id="viz"></canvas></div>`; drawViz(); }
  else if (c.kind === 'film') el.innerHTML = `<div class="panel film"><div class="cardh">Meridian Studios presents</div><div class="t">${esc(c.title)}</div><div class="l">${esc(c.logline || '')}</div><div id="script"></div></div>`;
}
function drawViz() {
  const cv = $('viz'); if (!cv || !analyser) return;
  const ctx = cv.getContext('2d'), data = new Uint8Array(analyser.frequencyBinCount);
  const loop = () => {
    if (!document.body.contains(cv)) return;
    cv.width = cv.clientWidth * devicePixelRatio; cv.height = cv.clientHeight * devicePixelRatio;
    analyser.getByteFrequencyData(data); ctx.clearRect(0, 0, cv.width, cv.height);
    const n = 24, w = cv.width / n; ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--accent2');
    for (let i = 0; i < n; i++) { const h = Math.max(2, data[i + 1] / 255 * cv.height); ctx.fillRect(i * w + 2, cv.height - h, w - 4, h); }
    requestAnimationFrame(loop);
  };
  loop();
}
function caption(who, text) { $('caption').innerHTML = `<span class="who">${esc(who === 'host' ? CH.host.name : who)}:</span>${esc(text)}`; }

async function playSegment(seg, token) {
  F.thinking = false;
  $('segtitle').textContent = seg.title || '';
  if (!['call_start', 'call_say', 'call_end', 'user_msg'].includes(seg.kind)) renderCard(seg.card);
  const words = seg.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0);
  scheduleBots(seg.bots, words / 2.5 * 1000 + (seg.after === 'song' ? 30000 : 3000));
  if (seg.after === 'film' && AC) score = playMusic({ genre: 'score', seconds: words / 2.4 + 20, volume: 0.5 });
  for (const l of seg.lines) {
    if (token !== run) return;
    caption(l.who, l.text);
    const sc = $('script'); if (sc) { sc.insertAdjacentHTML('beforeend', `<div class="line">${l.who === 'host' ? '' : `<span class="who">${esc(l.who)}</span>`}${esc(l.text)}</div>`); $('card').scrollTop = 1e6; }
    await speakLine(l.text, l.who, token);
    F.listening = false;
    if (l.who !== 'host') await sleep(150);
  }
  if (score) { score.stop(); score = null; }
  if (seg.after === 'song' && token === run) {
    const s = seg.song;
    renderCard({ kind: 'song', ...s });
    $('segtitle').textContent = 'Now playing'; $('caption').innerHTML = `🎵 <b>${esc(s.title)}</b> — ${esc(s.artist)}`;
    song = playMusic({ genre: s.genre, seconds: rand(38, 55), seed: hash(s.title + s.artist) });
    const mine = song;
    await Promise.race([mine.done, new Promise(r => { const iv = setInterval(() => { if (token !== run) { clearInterval(iv); r(); } }, 200); mine.done.then(() => clearInterval(iv)); })]);
    if (song === mine) song = null;
  }
}

// ---------------- show loop ----------------
const interrupts = [];
let callActive = false, wake = null, prefetch = null;
const callLog = [];
function interrupt(item, urgent) { interrupts.push(item); if (urgent) { cutAll(); if (wake) wake(); } }
function waitWake(ms) { return new Promise(res => { const t = setTimeout(() => { wake = null; res('timeout'); }, ms); wake = () => { clearTimeout(t); wake = null; res('wake'); }; }); }
function nextKind(ch, hint) {
  if (hint && ch.kinds.includes(hint) && Math.random() < 0.7) return hint;
  rotIdx[ch.id] = ((rotIdx[ch.id] ?? -1) + 1) % ch.kinds.length; return ch.kinds[rotIdx[ch.id]];
}
const isCallKind = k => k.startsWith('call');
async function showLoop() {
  for (;;) {
    try {
      const ch = CH;
      let seg;
      if (interrupts.length) { const it = interrupts.shift(); seg = await buildSegment(it.kind, it); }
      else if (callActive) { const r = await waitWake(90000); if (r === 'timeout' && callActive) { setCall(false); interrupts.push({ kind: 'call_end' }); } continue; }
      else if (prefetch && prefetch.ch === ch.id) { const p = prefetch.p; prefetch = null; seg = await p; }
      else seg = await buildSegment(nextKind(ch, null));
      if (seg.ch !== CH.id) continue;                                        // switched channel while writing
      if (interrupts.some(i => isCallKind(i.kind)) && !isCallKind(seg.kind)) continue; // a call came in
      if (callActive && !isCallKind(seg.kind) && seg.kind !== 'user_msg') continue;
      const token = run;
      if (!interrupts.length && !callActive && !isCallKind(seg.kind)) prefetch = { ch: ch.id, p: buildSegment(nextKind(ch, seg.next)) };
      await playSegment(seg, token);
      if (token === run && !callActive && !isCallKind(seg.kind)) await (Math.random() < 0.35 ? jingle() : sleep(900));
    } catch (e) { console.error(e); await sleep(2500); }
  }
}

// ---------------- channels UI ----------------
function renderTabs() {
  $('tabs').innerHTML = CHANNELS.map(c => `<button class="tab${c === CH ? ' on' : ''}" data-id="${c.id}">${c.icon} ${esc(c.name)}</button>`).join('');
  $('tabs').querySelectorAll('.tab').forEach(b => (b.onclick = () => switchChannel(b.dataset.id)));
}
function applyChannel() {
  document.body.dataset.ch = CH.id; mountFace(CH.host); renderTabs();
  $('chname').innerHTML = `<b>${esc(CH.name)}</b>with ${esc(CH.host.name)}`;
  viewerCount = Math.round(CH.base * rand(0.95, 1.05)); stats();
}
function switchChannel(id) {
  const c = CHANNELS.find(x => x.id === id); if (!c || c === CH) return;
  if (callActive) hangUp(true);
  CH = c; prefetch = null; interrupts.length = 0; cutAll(); botTimers.forEach(clearTimeout); botTimers = [];
  renderCard(null); $('caption').textContent = ''; $('segtitle').textContent = 'Tuning in…';
  reshuffleAudience(); applyChannel();
  addChat({ system: true, text: `📺 Now watching ${c.name}` });
  jingle(); if (wake) wake();
}

// ---------------- calling in ----------------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false;
function startListening() {
  if (!callActive || !SR || listening || F.speaking) return;
  rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = false;
  rec.onresult = e => { let txt = '', fin = false; for (const r of e.results) { txt += r[0].transcript; if (r.isFinal) fin = true; } $('heard').textContent = '“' + txt + '”'; if (fin && txt.trim()) callSay(txt.trim()); };
  rec.onerror = e => { if (/not-allowed/.test(e.error)) { alert('Allow the microphone to call in.'); hangUp(); } };
  rec.onend = () => { listening = false; };
  try { rec.start(); listening = true; $('callState').textContent = '— talk now 🎙️'; } catch {}
}
setInterval(() => {
  if (!callActive) return;
  if (F.speaking && listening) { try { rec.abort(); } catch {} listening = false; $('callState').textContent = '— presenter is talking'; }
  else if (!F.speaking && !F.thinking && !listening) startListening();
}, 400);
function setCall(on) {
  callActive = on; $('callBtn').classList.toggle('on', on); $('callBtn').textContent = on ? '✖' : '📞'; $('callbar').classList.toggle('on', on);
  if (!on && rec && listening) { try { rec.abort(); } catch {} listening = false; }
}
function callSay(text) {
  callLog.push(`${CFG.name}: ${text}`);
  addChat({ from: `${CFG.name} 📞`, me: true, city: CFG.city, text });
  $('callState').textContent = '— presenter is answering…';
  interrupt({ kind: 'call_say', text }, true);
}
function hangUp(silent) {
  setCall(false);
  for (let i = interrupts.length - 1; i >= 0; i--) if (isCallKind(interrupts[i].kind)) interrupts.splice(i, 1);
  if (!silent) interrupt({ kind: 'call_end' }, true);
}
$('callBtn').onclick = () => {
  if (callActive) return hangUp();
  if (!SR) alert("This browser can't hear your voice. Use Chrome or Safari — or type in the chat while you're on the call.");
  prefetch = null; setCall(true); callLog.length = 0; $('heard').textContent = '';
  addChat({ system: true, text: `📞 A caller from ${CFG.city} is on the line` });
  interrupt({ kind: 'call_start' }, true);
};
$('send').onsubmit = e => {
  e.preventDefault(); const t = $('msg').value.trim().slice(0, 400); $('msg').value = ''; if (!t) return;
  if (callActive) return callSay(t);
  addChat({ from: CFG.name, me: true, city: CFG.city, text: t });
  if (Math.random() < 0.7 || /\?/.test(t)) interrupt({ kind: 'user_msg', text: t }, false);
};
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; if (master) master.gain.value = muted ? 0 : 0.8; if (muted && window.speechSynthesis) speechSynthesis.cancel(); };

// ---------------- settings ----------------
$('gear').onclick = () => { $('sKey').value = CFG.key; $('sName').value = CFG.name; $('sCity').value = CFG.city; $('sStation').value = CFG.station; $('settings').hidden = false; };
$('sClose').onclick = () => ($('settings').hidden = true);
$('sSave').onclick = () => {
  CFG = { ...CFG, key: $('sKey').value.trim(), name: $('sName').value.trim() || DEF.name, city: $('sCity').value.trim() || DEF.city, station: $('sStation').value.trim() || DEF.station };
  try { localStorage.setItem('meridian_cfg', JSON.stringify(CFG)); } catch {}
  $('station').textContent = CFG.station.toUpperCase(); document.title = CFG.station; $('settings').hidden = true;
  addChat({ system: true, text: CFG.key ? `✅ AI connected (${isGroq() ? 'Groq' : 'Claude'})` : 'Running without AI (simple mode)' });
};

// ---------------- start ----------------
$('enter').onclick = () => {
  initAudio();
  if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(' '));
  $('gate').style.display = 'none'; $('app').hidden = false;
  $('station').textContent = CFG.station.toUpperCase(); document.title = CFG.station;
  applyChannel(); loadVoices();
  if (!CFG.key) addChat({ system: true, text: 'Tip: add a free Groq key in ⚙️ so the presenters write everything live.' });
  getNews(); startAmbient(); jingle().then(showLoop);
};
