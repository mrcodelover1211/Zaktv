'use strict';
// ZAK TV — runs 100% in the browser (works on GitHub Pages).
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------- settings & saved state ----------------
const DEF = { key: '', host: 'Nova', owner: 'Zak', channel: 'ZAK TV', lang: 'en-US', model: '',
  cities: 'Kinshasa:-4.32:15.31,Paris:48.85:2.35,New York:40.71:-74.01,Tokyo:35.68:139.69' };
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } };
let CFG = load('zaktv_cfg', DEF);
let store = load('zaktv_store', { coins: 250, owned: [], theme: 'classic' });
const save = () => { try { localStorage.setItem('zaktv_store', JSON.stringify(store)); } catch {} };
const cities = () => CFG.cities.split(',').map(s => { const [name, lat, lon] = s.split(':'); return { name: (name || '').trim(), lat: +lat, lon: +lon }; }).filter(c => c.name && !isNaN(c.lat));

const SHOP = [
  { id: 'neon', name: 'Neon studio lights', price: 300 }, { id: 'sunset', name: 'Sunset backdrop', price: 700 },
  { id: 'storm', name: 'Storm tracker wall', price: 1200 }, { id: 'gold', name: 'Golden anchor desk', price: 2000 },
  { id: 'space', name: 'Space station set', price: 3500 },
];

// ---------------- bot audience ----------------
const hue = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const BOTS = [
  ['SkyWatcher99', 'weather nerd who loves storms'], ['KinshasaKid', 'proud of Kinshasa, hypes everything'],
  ['ParisBaguette', 'French, a bit sarcastic, drops French words'], ['CloudSurfer', 'chill, says lol a lot'],
  ['NewsHound', 'serious, asks follow-up questions about the news'], ['TornadoTina', 'dramatic, CAPS when excited'],
  ['DJ_Thunder', 'music lover, asks for songs'], ['GrandmaRose', 'sweet, polite, confused by the internet'],
  ['PixelPete', 'gamer, compares everything to video games'], ['CaptainCumulus', 'pilot, talks flying conditions'],
  ['RainyDay_Ray', 'gloomy, loves rain'], ['SunnySofia', 'always positive'],
  ['TrollingTom', 'harmless troll who teases the host'], ['FactCheckFiona', 'nerdy, corrects people'],
  ['LagosLight', 'from Lagos, friendly'], ['TokyoDrift', 'from Tokyo, night owl'],
  ['MemeLord42', 'memes and jokes'], ['CoffeeCarl', 'always drinking coffee'],
  ['QuietQuinn', 'rarely talks, very short messages'], ['HypeHannah', 'superfan of the host'],
  ['StormChaserSam', 'wants extreme weather'], ['ProfessorPluvio', 'meteorology professor, technical'],
  ['NightShiftNina', 'watches from her night shift'], ['FootballFred', 'turns everything into football talk'],
  ['ChefChloe', 'suggests food for the weather'], ['BrusselsBen', 'from Brussels, friendly'],
  ['NYC_Nate', 'New Yorker, fast and blunt'], ['ZenZara', 'calm, philosophical'],
  ['GoldTipper', 'rich, loves tipping coins'], ['Newbie_Noah', 'first time watching, asks basic questions'],
].map(([name, vibe]) => ({ name, vibe, online: false, color: `hsl(${hue(name)} 75% 65%)` }));
BOTS.slice().sort(() => Math.random() - 0.5).slice(0, 14).forEach(b => (b.online = true));
const online = () => BOTS.filter(b => b.online);

const LINES = {
  generic: ['lets gooo', 'hi everyone 👋', '{host} is on fire today', 'this show never stops 😂', 'lol', 'love this channel',
    'who else is watching from bed', '{host} say hi to me pls', 'W host', 'brb coffee', 'back!', 'can we get more weather',
    'hello from {city}', 'the ticker is hypnotic', '👏👏', '🔥🔥🔥', 'what time is it for you guys?', 'chat is moving fast today'],
  intro: ["we're live!", 'hiii {host}', 'made it on time', "let's go {host}", 'good vibes only today'],
  weather: ['{city} looking {desc} today', 'do i need an umbrella??', '{temp} degrees is crazy', 'storm season ⛈️',
    'bring a jacket people', 'weather nerds unite', 'perfect beach weather lol', 'rain again 😩'],
  news: ['wow', "didn't know that", 'source?', 'big news', 'crazy world', 'thanks for the update {host}', "that's wild", 'hmm interesting'],
  shop: ['NEW SET 😍', 'spending our coins well', 'that looks expensive', 'glow up!', 'worth it'],
  chat: ['SHOUTOUT 🙌', 'omg the host said my name', 'legend', 'hi {host}!!'],
  zak: ['{owner} IN THE CHAT', 'boss is here 👑', 'hi {owner}!', 'the owner speaks', 'W {owner}', '{owner} 🐐'],
  call: ['📞 a caller!!', 'is that {owner} on the phone?', 'speakerphone energy', 'hi {owner} 👋'],
};
const fill = (s, ctx = {}) => s.replace(/\{(\w+)\}/g, (_, k) => ctx[k] ?? (k === 'host' ? CFG.host : k === 'owner' ? CFG.owner : k === 'city' ? (pick(cities()) || { name: 'Kinshasa' }).name : ''));

// ---------------- chat ----------------
const chat = [];
function addChat(m) {
  chat.push(m); if (chat.length > 120) chat.shift();
  const box = $('chat'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const d = document.createElement('div');
  if (m.system) { d.className = 'msg sys'; d.textContent = m.text; }
  else {
    d.className = 'msg' + (m.owner ? ' owner' : '') + (m.tip ? ' tip' : '');
    d.innerHTML = (m.tip ? `<span class="tipb">🪙 ${m.tip}</span>` : '') + `<span class="n" style="color:${m.owner ? '#ffd34d' : m.color}">${m.owner ? '👑 ' : ''}${esc(m.from)}</span>${esc(m.text)}`;
  }
  box.appendChild(d);
  while (box.children.length > 160) box.firstChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
}
function stats() { $('viewers').textContent = online().length + 1; $('coins').textContent = store.coins.toLocaleString(); }
function botSay(bot, text) {
  if (!bot || !bot.online) return;
  const m = { from: bot.name, color: bot.color, text };
  if (Math.random() < (bot.name === 'GoldTipper' ? 0.3 : 0.06)) {
    m.tip = Math.round(bot.name === 'GoldTipper' ? rand(50, 300) : rand(5, 80));
    store.coins += m.tip; save(); stats();
  }
  addChat(m);
}
const recentChat = (n = 12) => chat.slice(-n).filter(m => !m.system).map(m => `${m.from}: ${m.text}`).join('\n') || '(chat is quiet)';
let botTimers = [];
function scheduleBots(lines, windowMs) {
  botTimers.forEach(clearTimeout); botTimers = [];
  lines.forEach(l => {
    const bot = BOTS.find(b => b.name === l.name && b.online) || pick(online());
    const t = setTimeout(() => { botTimers = botTimers.filter(x => x !== t); botSay(bot, l.text); }, rand(800, Math.max(1500, windowMs)));
    botTimers.push(t);
  });
}
const fallbackBots = (kind, ctx = {}, n = 6) => Array.from({ length: n }, () => ({
  name: pick(online()).name, text: fill(pick(Math.random() < 0.65 ? LINES[kind] || LINES.generic : LINES.generic), ctx) }));

function startAmbient() {
  setInterval(() => { if (botTimers.length && Math.random() < 0.6) return; if (Math.random() < 0.35) botSay(pick(online()), fill(pick(LINES.generic))); }, 3000);
  setInterval(() => {
    if (Math.random() < 0.4) return;
    const on = online().length, joining = on < 8 ? true : on > 26 ? false : Math.random() < 0.55;
    const b = pick(BOTS.filter(x => x.online !== joining)); if (!b) return;
    b.online = joining; if (joining && Math.random() < 0.4) addChat({ system: true, text: `${b.name} joined` });
    stats();
  }, 12000);
}

// ---------------- data: weather & news ----------------
const WMO = c => c === 0 ? ['☀️', 'clear'] : c <= 2 ? ['⛅', 'partly cloudy'] : c === 3 ? ['☁️', 'cloudy'] : c <= 48 ? ['🌫️', 'foggy']
  : c <= 57 ? ['🌦️', 'drizzly'] : c <= 67 ? ['🌧️', 'rainy'] : c <= 77 ? ['❄️', 'snowy'] : c <= 82 ? ['🌦️', 'showery']
  : c <= 86 ? ['🌨️', 'snow showers'] : ['⛈️', 'stormy'];
let weatherCache = { at: 0, data: null };
async function getWeather() {
  if (weatherCache.data && Date.now() - weatherCache.at < 20 * 60e3) return weatherCache.data;
  const cs = cities(); if (!cs.length) return null;
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${cs.map(c => c.lat)}&longitude=${cs.map(c => c.lon)}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`;
    let j = await (await fetch(u)).json(); if (!Array.isArray(j)) j = [j];
    const out = j.map((x, i) => { const [icon, desc] = WMO(x.current.weather_code); return { city: cs[i].name, temp: Math.round(x.current.temperature_2m), wind: Math.round(x.current.wind_speed_10m), icon, desc,
      max: Math.round(x.daily.temperature_2m_max[0]), min: Math.round(x.daily.temperature_2m_min[0]), rain: x.daily.precipitation_probability_max[0] ?? 0 }; });
    weatherCache = { at: Date.now(), data: out };
  } catch (e) { console.warn('weather', e); }
  return weatherCache.data;
}
let newsCache = { at: 0, items: [] };
const used = new Set();
async function getNews() {
  if (newsCache.items.length && Date.now() - newsCache.at < 15 * 60e3) return newsCache.items;
  let items = [];
  try { // BBC World via rss2json (allows browser requests)
    const j = await (await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent('https://feeds.bbci.co.uk/news/world/rss.xml'))).json();
    items = (j.items || []).map(i => i.title).filter(Boolean);
  } catch (e) { console.warn('bbc', e); }
  if (!items.length) try { // backup: Hacker News top stories
    const ids = (await (await fetch('https://hacker-news.firebaseio.com/v0/topstories.json')).json()).slice(0, 15);
    items = (await Promise.all(ids.map(id => fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then(r => r.json()).catch(() => null)))).filter(Boolean).map(i => i.title);
  } catch (e) { console.warn('hn', e); }
  if (items.length) { newsCache = { at: Date.now(), items: items.slice(0, 40) }; $('tickerInner').textContent = items.slice(0, 12).join('   •   '); }
  return newsCache.items;
}

// ---------------- AI brain: Groq (free, key starts with gsk_) or Anthropic (sk-ant-) ----------------
const isGroq = () => CFG.key.startsWith('gsk_');
const GROQ_MODELS = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
let groqModel = 0, aiCooldownUntil = 0;
async function callGroq(system, user) {
  for (let tries = 0; tries < GROQ_MODELS.length; tries++) {
    const model = CFG.model && !CFG.model.startsWith('claude') ? CFG.model : GROQ_MODELS[groqModel];
    const body = { model, max_tokens: 1200, temperature: 0.9, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
    if (model.includes('gpt-oss')) body.reasoning_effort = 'low';
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + CFG.key }, body: JSON.stringify(body) });
    if (r.ok) return (await r.json()).choices[0].message.content || '';
    const err = await r.text(); console.warn('Groq', r.status, err);
    if (r.status === 401) { addChat({ system: true, text: '⚠️ Groq key rejected — check ⚙️ settings' }); return ''; }
    if (r.status === 429) { aiCooldownUntil = Date.now() + 60e3; return ''; } // free limit hit: simple mode for a minute
    if (CFG.model && !CFG.model.startsWith('claude')) return '';
    groqModel = (groqModel + 1) % GROQ_MODELS.length; // model unavailable: try the next one
  }
  return '';
}
async function callAnthropic(system, user) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': CFG.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: CFG.model && CFG.model.startsWith('claude') ? CFG.model : 'claude-haiku-5-5', max_tokens: 800, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!r.ok) { console.warn('Claude', r.status, await r.text()); if (r.status === 401) addChat({ system: true, text: '⚠️ API key rejected — check ⚙️ settings' }); return ''; }
  return (await r.json()).content.filter(c => c.type === 'text').map(c => c.text).join('');
}
async function askClaude(user) {
  if (!CFG.key || Date.now() < aiCooldownUntil) return null;
  const system = `You are ${CFG.host}, the warm, witty, high-energy host of "${CFG.channel}", a non-stop live TV show about weather and news. Your words are read aloud by text-to-speech, so: no emojis, no markdown, no stage directions, no lists. Sound natural and lively, like real live TV. The channel owner is ${CFG.owner}; treat him like the boss and a good friend.
Viewers in the live chat right now (name - personality):
${online().map(b => `${b.name} - ${b.vibe}`).join('\n')}
Reply with ONLY a JSON object, nothing else:
{"title": "short on-screen title", "host": "what you say out loud", "bots": [{"name": "viewer name", "text": "chat message"}]}
Give 5-9 bot messages: short, casual live-chat style (lowercase, slang, emojis allowed in chat), each matching that viewer's personality and reacting to what you said. Only use viewer names from the list.`;
  try {
    const text = isGroq() ? await callGroq(system, user) : await callAnthropic(system, user);
    if (!text) return null;
    const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return j.host ? { title: j.title, host: String(j.host), bots: Array.isArray(j.bots) ? j.bots.filter(b => b && b.text) : [] } : null;
  } catch (e) { console.warn('AI', e); return null; }
}

// ---------------- segments ----------------
const ROTATION = ['intro', 'weather', 'news', 'chat', 'news', 'weather', 'shop', 'news', 'chat'];
let rot = 0, segId = 0, callActive = false;
const callLog = [];
async function buildSegment(kind, extra = {}) {
  const chatCtx = `\n\nRecent live chat:\n${recentChat()}`, O = CFG.owner;
  let prompt, fb, card = null, ctx = {};
  if (kind === 'intro') {
    prompt = `Open the show: welcome everyone to ${CFG.channel}, tell them weather and news are coming up. 3-4 sentences.` + chatCtx;
    fb = { title: 'We are LIVE', host: `Good evening and welcome to ${CFG.channel}! I'm ${CFG.host}, and we never stop. Coming up: weather from around the world, the latest headlines, and of course your messages in the chat. Let's go!` };
  } else if (kind === 'weather') {
    const w = await getWeather(); if (!w) return buildSegment('chat');
    card = { kind: 'weather', items: w }; ctx = { city: w[0].city, temp: w[0].temp, desc: w[0].desc };
    prompt = `Do the weather segment from this live data:\n${w.map(x => `${x.city}: ${x.temp}°C now, ${x.desc}, high ${x.max} low ${x.min}, ${x.rain}% chance of rain, wind ${x.wind} km/h`).join('\n')}\nMention every city. 4-6 sentences.` + chatCtx;
    fb = { title: 'World Weather', host: `Let's check the skies! ` + w.map(x => `In ${x.city}, it's ${x.temp} degrees and ${x.desc}, with a high of ${x.max} and a ${x.rain} percent chance of rain.`).join(' ') + ` That's your weather!` };
  } else if (kind === 'news') {
    const all = await getNews();
    let fresh = all.filter(h => !used.has(h)); if (fresh.length < 3) { used.clear(); fresh = all; }
    const heads = fresh.slice(0, 3); if (!heads.length) return buildSegment('weather');
    heads.forEach(h => used.add(h)); card = { kind: 'news', items: heads };
    prompt = `Present these real headlines as a news segment. Explain each in one sentence in your own words without inventing facts beyond the headline:\n- ${heads.join('\n- ')}\n4-6 sentences.` + chatCtx;
    fb = { title: 'Headlines', host: `Time for the news. Top story: ${heads[0]}. ${heads[1] ? `Also: ${heads[1]}.` : ''} ${heads[2] ? `And finally: ${heads[2]}.` : ''}` };
  } else if (kind === 'chat') {
    const names = [...new Set(chat.slice(-15).filter(m => !m.system && !m.owner).map(m => m.from))].slice(0, 3);
    prompt = `Chat segment: react to the recent chat, shout out 2-3 viewers by name, answer a question if someone asked one. 3-5 sentences.` + chatCtx;
    fb = { title: 'Chat Time', host: `Let's look at the chat! ${names.length ? `Big shout out to ${names.join(', ')}.` : 'Hello to everyone watching!'} You're the best audience on the planet!` };
  } else if (kind === 'shop') {
    const next = SHOP.find(i => !store.owned.includes(i.id));
    const top = Object.entries(chat.filter(m => m.tip).reduce((a, m) => ((a[m.from] = (a[m.from] || 0) + m.tip), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]);
    if (next && store.coins >= next.price) {
      store.coins -= next.price; store.owned.push(next.id); store.theme = next.id; save(); stats();
      document.body.dataset.theme = next.id;
      card = { kind: 'shop', bought: true, item: next.name, price: next.price };
      prompt = `You just spent ${next.price} coins from viewer tips on a studio upgrade: "${next.name}". It's live on screen now. Announce it with excitement and thank the top tippers${top.length ? ` (${top.join(', ')})` : ''}. ${store.coins} coins left. 2-4 sentences.` + chatCtx;
      fb = { title: 'New Studio Upgrade!', host: `Thanks to your tips, we just bought the ${next.name}! ${top.length ? `Special thanks to ${top.join(' and ')}.` : ''} Looking fancy in here!` };
    } else {
      card = { kind: 'shop', bought: false, item: next ? next.name : 'Shop complete', price: next ? next.price : 0, coins: store.coins };
      prompt = (next ? `Short tip-jar segment: we have ${store.coins} coins, the next studio upgrade "${next.name}" costs ${next.price}. Playfully encourage tips. 2-3 sentences.` : `We own every studio upgrade and have ${store.coins} coins. Brag about the studio. 2-3 sentences.`) + chatCtx;
      fb = { title: 'Tip Jar', host: next ? `Tip jar check: ${store.coins} coins. The ${next.name} costs ${next.price}, keep those tips coming!` : `We own the whole shop! Fanciest studio on the internet.` };
    }
  } else if (kind === 'zakchat') {
    prompt = `${O} just wrote in the chat: "${extra.text}". Respond to him live. 1-3 sentences.` + chatCtx;
    fb = { title: `Message from ${O}`, host: pick([`Oh, the boss is in the chat! ${O} says: ${extra.text}. Love it!`, `${O} just wrote: ${extra.text}. Great to have you here, boss!`]) };
    kind = 'zak';
  } else if (kind === 'call_start') {
    prompt = `${O} is calling in live on the studio phone line! Greet him on air and invite him to talk. 1-2 sentences.`;
    fb = { title: '📞 Caller on the line', host: `We have a caller on the line! ${O}, you're live on ${CFG.channel}, go ahead!` }; kind = 'call';
  } else if (kind === 'call_say') {
    prompt = `You're on a live phone call with ${O}, on air. The call so far:\n${callLog.slice(-10).join('\n')}\nHe just said: "${extra.text}". Respond naturally, like talking on the phone live on TV. 1-3 sentences, leave room for him to talk.`;
    fb = { title: '📞 Live call', host: pick([`Ha, I hear you! Tell me more.`, `Great point, ${O}. What else is on your mind?`, `Okay, I love that. Keep going!`]) }; kind = 'call';
  } else if (kind === 'call_end') {
    prompt = `${O} just hung up the call. Thank him and go back to the show. 1-2 sentences.`;
    fb = { title: 'Back to the show', host: `Thanks for calling, ${O}! Alright everyone, back to the show.` }; kind = 'call';
  }
  F.thinking = true;
  const ai = await askClaude(prompt);
  const r = ai || { ...fb, bots: fallbackBots(kind === 'call' ? 'call' : kind, ctx) };
  return { id: ++segId, kind, title: r.title || fb.title, text: r.host, card, bots: r.bots };
}

// ---------------- show loop ----------------
const interrupts = [];
let wake = null;
function interrupt(item, urgent) { interrupts.push(item); if (urgent && wake) wake('interrupt'); }
function waitFor(ms) { return new Promise(res => { const t = setTimeout(() => done('timeout'), ms); function done(r) { clearTimeout(t); wake = null; res(r); } wake = done; }); }
let spokenResolve = null;

async function showLoop() {
  for (;;) {
    try {
      let seg;
      if (interrupts.length) { const i = interrupts.shift(); seg = await buildSegment(i.kind, i); }
      else if (callActive) {
        const r = await waitFor(90000);
        if (r === 'timeout' && callActive) { setCall(false); interrupt({ kind: 'call_end' }); }
        continue;
      } else seg = await buildSegment(ROTATION[rot++ % ROTATION.length]);
      if (interrupts.some(i => i.kind.startsWith('call')) && seg.kind !== 'call') continue;
      if (seg.kind === 'call') callLog.push(`${CFG.host}: ${seg.text}`);
      const est = seg.text.split(/\s+/).length / 2.5 * 1000;
      scheduleBots(seg.bots, est + 3000);
      const spoken = new Promise(r => (spokenResolve = r));
      showSegment(seg);
      const res = await Promise.race([spoken, waitFor(est * 1.8 + 6000)]);
      if (wake) wake('done');
      if (res !== 'interrupt') await waitFor(seg.kind === 'call' ? 300 : 1800);
    } catch (e) { console.error(e); await sleep(3000); }
  }
}

// ---------------- animated face ----------------
const F = { look: { x: 0, y: 0 }, lookT: { x: 0, y: 0 }, nextLook: 0, blinkAt: 2, mouth: 0, pulse: 0, speaking: false, thinking: false, brow: 0, last: 0 };
const els = { head: $('head'), eyeL: $('eyeL'), eyeR: $('eyeR'), browL: $('browL'), browR: $('browR'), mouth: $('mouth'), pupils: document.querySelectorAll('.pupil') };
const mouthPath = (o, s) => { const x = 120, y = 158, w = 21 - o * 3, cy = y - s * 4; return `M${x - w},${cy} Q${x},${y - 2 - o * 4 - s} ${x + w},${cy} Q${x},${y + 3 + o * 22 + s * 5} ${x - w},${cy} Z`; };
function frame(ts) {
  const t = ts / 1000, dt = Math.min(0.05, t - F.last); F.last = t;
  if (t > F.nextLook) {
    F.nextLook = t + (F.speaking ? 1.2 + Math.random() * 2 : 1.5 + Math.random() * 3);
    F.lookT = F.thinking ? { x: 0.8, y: -1 } : (F.speaking && Math.random() < 0.6) ? { x: 0, y: 0 } : { x: Math.random() * 2 - 1, y: Math.random() * 1.2 - 0.6 };
  }
  F.look.x += (F.lookT.x - F.look.x) * Math.min(1, dt * 10); F.look.y += (F.lookT.y - F.look.y) * Math.min(1, dt * 10);
  if (t > F.blinkAt) { F.blinkAt = t + 2 + Math.random() * 4; F.blinkStart = t; }
  const bp = F.blinkStart ? (t - F.blinkStart) / 0.16 : 2, eyeS = bp < 1 ? Math.abs(1 - 2 * bp) * 0.9 + 0.1 : 1;
  const target = F.speaking ? 0.2 + 0.55 * Math.abs(Math.sin(t * 13 + Math.sin(t * 4) * 2)) + F.pulse * 0.35 : 0;
  F.pulse *= 0.86; F.mouth += (target - F.mouth) * Math.min(1, dt * 22);
  const browT = F.thinking ? 1 : F.speaking ? 0.35 + 0.35 * Math.max(0, Math.sin(t * 2.3)) : 0;
  F.brow += (browT - F.brow) * Math.min(1, dt * 6);
  const bob = F.speaking ? Math.sin(t * 5) * 1.6 : Math.sin(t * 1.2) * 1.2, tilt = F.thinking ? -6 : F.speaking ? Math.sin(t * 1.7) * 3.5 : Math.sin(t * 0.7) * 2;
  els.head.setAttribute('transform', `rotate(${tilt} 120 190) translate(0 ${bob})`);
  for (const [e, cx] of [[els.eyeL, 97], [els.eyeR, 143]]) e.setAttribute('transform', `translate(${cx} 110) scale(1 ${eyeS}) translate(${-cx} -110)`);
  els.pupils.forEach(p => p.setAttribute('transform', `translate(${F.look.x * 5} ${F.look.y * 3})`));
  els.browL.setAttribute('transform', `translate(0 ${-F.brow * 6})`); els.browR.setAttribute('transform', `translate(0 ${-F.brow * (F.thinking ? 9 : 6)})`);
  els.mouth.setAttribute('d', mouthPath(F.mouth, F.speaking ? 0.3 : F.thinking ? -0.2 : 0.8));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------- voice ----------------
let voice = null, speakId = 0, muted = false;
function pickVoice() {
  const vs = speechSynthesis.getVoices(), lang = CFG.lang.slice(0, 2), ok = vs.filter(v => v.lang.toLowerCase().startsWith(lang));
  voice = ok.find(v => /natural|neural|google|samantha|aria|jenny|daniel/i.test(v.name)) || ok[0] || vs[0] || null;
}
if ('speechSynthesis' in window) { speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); }
function speak(text) {
  const id = ++speakId; if (window.speechSynthesis) speechSynthesis.cancel();
  stopListening();
  const finish = () => { if (id !== speakId) return; F.speaking = false; spokenResolve && spokenResolve('spoken'); setTimeout(startListening, 250); };
  if (muted || !window.speechSynthesis) { F.speaking = true; setTimeout(finish, text.split(/\s+/).length / 2.6 * 1000); return; }
  const parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text]; let i = 0;
  const next = () => {
    if (id !== speakId) return;
    if (i >= parts.length || muted) return finish();
    const u = new SpeechSynthesisUtterance(parts[i++].trim());
    if (voice) u.voice = voice; u.lang = CFG.lang; u.rate = 1.03;
    u.onstart = () => { if (id === speakId) F.speaking = true; };
    u.onboundary = () => (F.pulse = 1); u.onend = next; u.onerror = next;
    speechSynthesis.speak(u);
  };
  next();
}
function showSegment(seg) {
  F.thinking = false;
  $('segtitle').textContent = seg.title || '';
  $('caption').innerHTML = `<span class="who">${esc(CFG.host)}:</span>${esc(seg.text)}`;
  if (seg.kind !== 'call' && seg.kind !== 'zak') renderCard(seg.card);
  speak(seg.text);
}
function renderCard(c) {
  const el = $('card');
  if (!c) { el.innerHTML = ''; return; }
  if (c.kind === 'weather') el.innerHTML = `<div class="panel"><div class="cardh">Live weather</div><div class="wgrid">${c.items.map(w => `<div class="wcity"><div class="i">${w.icon}</div><div class="t">${w.temp}°</div><div class="c">${esc(w.city)}</div><div class="d">${esc(w.desc)} · ${w.min}°/${w.max}° · 💧${w.rain}%</div></div>`).join('')}</div></div>`;
  else if (c.kind === 'news') el.innerHTML = `<div class="panel news"><div class="cardh">Headlines</div><ul>${c.items.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>`;
  else if (c.kind === 'shop') el.innerHTML = `<div class="panel shop"><div class="cardh">${c.bought ? 'Studio upgrade bought!' : 'Tip jar'}</div><div class="big">${c.bought ? '🛍️' : '🪙'}</div><div class="n">${esc(c.item)}</div><div class="d">${c.bought ? `−${c.price} coins` : c.price ? `${c.coins} / ${c.price} coins` : ''}</div></div>`;
}

// ---------------- calling ----------------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false;
function startListening() {
  if (!callActive || !SR || listening || F.speaking) return;
  rec = new SR(); rec.lang = CFG.lang; rec.interimResults = true; rec.continuous = false;
  rec.onresult = e => {
    let txt = '', fin = false; for (const r of e.results) { txt += r[0].transcript; if (r.isFinal) fin = true; }
    $('heard').textContent = '“' + txt + '”';
    if (fin && txt.trim()) callSay(txt.trim());
  };
  rec.onerror = e => { if (/not-allowed/.test(e.error)) { alert('Allow the microphone to call the show.'); hangUp(); } };
  rec.onend = () => { listening = false; if (callActive && !F.speaking) setTimeout(startListening, 300); };
  try { rec.start(); listening = true; $('callState').textContent = '— talk now 🎙️'; } catch {}
}
function stopListening() { if (rec && listening) try { rec.abort(); } catch {} listening = false; if (callActive) $('callState').textContent = '— host is talking'; }
function setCall(on) {
  callActive = on; $('callBtn').classList.toggle('on', on); $('callBtn').textContent = on ? '✖' : '📞'; $('callbar').classList.toggle('on', on);
  if (!on) stopListening();
}
function callSay(text) {
  callLog.push(`${CFG.owner}: ${text}`);
  addChat({ from: `${CFG.owner} 📞`, owner: true, text });
  $('callState').textContent = '— host is answering…';
  interrupt({ kind: 'call_say', text }, true);
}
function hangUp() {
  setCall(false);
  interrupts.splice(0, interrupts.length, ...interrupts.filter(i => !i.kind.startsWith('call')));
  interrupt({ kind: 'call_end' }, true);
}
$('callBtn').onclick = () => {
  if (callActive) return hangUp();
  if (!SR) alert("This browser can't hear your voice. Use Chrome or Safari — or type in the chat during the call.");
  setCall(true); callLog.length = 0; $('heard').textContent = '';
  addChat({ system: true, text: `📞 ${CFG.owner} is calling in` });
  scheduleBots(fallbackBots('call', {}, 3), 4000);
  interrupt({ kind: 'call_start' }, true);
};

// ---------------- your chat ----------------
$('send').onsubmit = e => {
  e.preventDefault(); const t = $('msg').value.trim().slice(0, 400); $('msg').value = ''; if (!t) return;
  if (callActive) return callSay(t);
  addChat({ from: CFG.owner, owner: true, text: t });
  scheduleBots(fallbackBots('zak', {}, 3), 4000);
  interrupt({ kind: 'zakchat', text: t }, false);
};
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; if (muted && window.speechSynthesis) speechSynthesis.cancel(); };

// ---------------- settings ----------------
function openSettings() { $('sKey').value = CFG.key; $('sHost').value = CFG.host; $('sOwner').value = CFG.owner; $('sCities').value = CFG.cities; $('settings').hidden = false; }
$('gear').onclick = openSettings;
$('sClose').onclick = () => ($('settings').hidden = true);
$('sSave').onclick = () => {
  CFG = { ...CFG, key: $('sKey').value.trim(), host: $('sHost').value.trim() || DEF.host, owner: $('sOwner').value.trim() || DEF.owner, cities: $('sCities').value.trim() || DEF.cities };
  try { localStorage.setItem('zaktv_cfg', JSON.stringify(CFG)); } catch {}
  weatherCache = { at: 0, data: null }; $('msg').placeholder = `Write as ${CFG.owner}…`; $('settings').hidden = true;
  addChat({ system: true, text: CFG.key ? (isGroq() ? '✅ AI brain connected (Groq)' : '✅ AI brain connected (Claude)') : 'Running in simple mode (no API key)' });
};

// ---------------- start ----------------
$('enter').onclick = () => {
  if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); // unlock audio on phones
  $('gate').style.display = 'none'; $('app').hidden = false;
  $('chan').textContent = CFG.channel; $('msg').placeholder = `Write as ${CFG.owner}…`;
  document.body.dataset.theme = store.theme; stats(); pickVoice();
  if (!CFG.key) addChat({ system: true, text: 'Tip: add a free Groq key (or Anthropic key) in ⚙️ to make the host smart.' });
  setTimeout(() => botSay(pick(online()), fill(pick(LINES.zak))), 2500);
  getNews(); startAmbient(); showLoop();
};
