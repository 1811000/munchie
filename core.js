// What is saved, the shopping friend's face, moves and voice, sounds, messages, sheets, levels, and buying something.
// The files share their names: words.js, parse.js, pal.js, core.js, list.js, sheets.js, start.js load in that order.
const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem('munchie-' + k); } catch { return null; } },
  set(k, v) { try { v === null ? localStorage.removeItem('munchie-' + k) : localStorage.setItem('munchie-' + k, v); return true; } catch { return false; } },
  json(k, ok, other) { try { const v = JSON.parse(this.get(k)); return ok(v) ? v : other; } catch { return other; } }
};
// Builds an element. Text always goes in as text, so nothing typed can become markup.
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'svg') e.innerHTML = v; // only drawings from pal.js and the icons below
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...real(kids));
  return e;
}
const real = (kids) => kids.flat(9).filter((x) => x !== undefined && x !== null && x !== false && x !== '');
const btn = (text, onclick, cls = 'btn', more) => h('button', { type: 'button', class: cls, onclick, ...more }, text);
const press = (b, on) => b.setAttribute('aria-pressed', !!on);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const DAY = 864e5;
const APP = document.title; // the app's name
const ICON = {
  find: '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="9.5" cy="9.5" r="6"/><path d="M14 14l5 5"/></svg>',
  mic: '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  link: '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3h7v7M19 3l-9 9M16 13v6H3V6h6"/></svg>'
};

/* ---------- Saved things (README.md lists every key) ---------- */
// What can't be read is left out, never allowed to stop the app from opening; the untouched text stays in 'damaged'.
const named = (x) => isObj(x) && typeof x.name === 'string' && !!x.name.trim(), pairs = (l) => l.filter((e) => Array.isArray(e) && typeof e[0] === 'string' && named(e[1]));
const readItems = () => new Map(pairs(store.json('items', Array.isArray, [])).map(([id, d]) => [id, mend(d)]));
// What earlier versions kept apart moves into the note: a checklist (until version 20) and the month a wish was meant for (until version 22)
const monthText = (m) => new Date(+m.slice(0, 4), m.slice(5, 7) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
const wishBy = (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? 'Maybe by ' + monthText(m) : '';
const intoNote = ({ steps, by, ...x }) => { const more = [steps?.map((s) => s.t + (s.d ? ' ✓' : '')).join(', '), by && wishBy(by)].filter(Boolean); return more.length ? { ...x, note: [x.note, ...more].filter(Boolean).join('\n') } : x; };
function mend(d) {
  const x = { ...d, at: Number.isFinite(d.at) ? d.at : Date.now() }, fits = { day: isDay, ordered: isDay, due: isDay, back: isDay, got: isDay, time: isTime, rep: isRep, price: Number.isFinite, date: Number.isFinite, steps: (l) => Array.isArray(l) && l.every((s) => typeof s?.t === 'string') };
  for (const k of ['cat', 'qty', 'note', 'link', 'photo', 'list', 'by', 'shop']) fits[k] = (v) => typeof v === 'string';
  for (const k in fits) if (x[k] !== undefined && !fits[k](x[k])) delete x[k];
  return intoNote(x);
}
let all = readItems();
if (store.get('items') && all.size !== store.json('items', Array.isArray, 0).length) store.set('damaged', store.get('items'));
const waiting = store.json('pending', Array.isArray, []).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && (!e[1] || named(e[1]))); // earlier versions kept unsaved changes apart
if (waiting.length) {
  for (const [id, d] of waiting) d ? all.set(id, mend(d)) : all.delete(id);
  if (store.set('items', JSON.stringify([...all]))) store.set('pending', '[]');
}
const firstRun = !all.size && !store.get('history');
const FIELDS = ['cat', 'qty', 'price', 'note', 'link', 'photo', 'urgent', 'low', 'list', 'day', 'time', 'rep', 'back', 'got', 'nag', 'wish', 'date', 'shop', 'ordered', 'due'];
const data = (x) => {
  const d = { name: x.name, done: !!x.done, at: x.at };
  for (const k of FIELDS) if (Array.isArray(x[k]) ? x[k].length : x[k]) d[k] = x[k];
  return d;
};
const get = (id) => all.has(id) ? { id, ...all.get(id) } : null;
const items = () => [...all].map(([id, d]) => ({ id, ...d })).sort((a, b) => b.at - a.at);

const readPast = () => new Map(pairs(store.json('history', Array.isArray, [])));
let past = readPast(); // by lower-case name: { name, n: times fed, fav, cat, price, note, link, photo }
if (!store.get('history')) for (const x of items()) past.set(keyOf(x.name), { name: x.name, n: 1 });
const readBought = () => store.json('bought', Array.isArray, []).filter((b) => named(b) && Number.isFinite(b.at));
let bought = readBought(); // { id, name, at, qty, cost, cat, wish }
const readRemoved = () => store.json('removed', Array.isArray, []).filter((r) => named(r?.item) && Date.now() - r.at < 30 * DAY).map((r) => ({ ...r, item: mend(r.item) }));
let removed = readRemoved();
const readLists = () => store.json('lists', (l) => Array.isArray(l) && l.every(named) && l.some((x) => x.id === 'main'), [{ id: 'main', name: 'My list' }]);
let lists = readLists();
let current = lists.some((l) => l.id === store.get('current')) ? store.get('current') : 'main';
const keep = {
  past: () => store.set('history', JSON.stringify([...past])),
  bought: () => { bought = bought.slice(-3000); store.set('bought', JSON.stringify(bought)); },
  removed: () => store.set('removed', JSON.stringify(removed)),
  lists: () => store.set('lists', JSON.stringify(lists)),
  game: () => store.set('game', JSON.stringify(game))
};

// Saves changes [[id, data | null], ...] and gives back a function that undoes just these
function change(list) {
  const old = list.map(([id]) => [id, all.get(id) || null]);
  for (const [id, d] of list) d ? all.set(id, d) : all.delete(id);
  const back = new Set(list.filter(([, d]) => d).map(([id]) => id));
  if (removed.some((r) => back.has(r.id))) { removed = removed.filter((r) => !back.has(r.id)); keep.removed(); }
  const ok = store.set('items', JSON.stringify([...all]));
  $('status').hidden = ok;
  if (!ok) $('status').textContent = 'I can’t save on this device. Check that private browsing is off and there’s free space.';
  render();
  return () => change(old);
}
const patch = (x, d) => change([[x.id, data({ ...x, ...d })]]);
function discard(x) {
  removed = [...removed.filter((r) => r.id !== x.id), { id: x.id, at: Date.now(), item: data(x) }];
  keep.removed();
  toast('Deleted ' + x.name, change([[x.id, null]]));
  say('Out of the basket!');
}
function remember(name, more = {}, times = 0) {
  const old = past.get(keyOf(name));
  past.set(keyOf(name), { ...old, ...more, name, n: (old?.n || 0) + times });
  keep.past();
}

/* ---------- Words for things ---------- */
const onWay = (x) => !!x.ordered && !x.done; // ordered online, not here yet
const dayOf = (x) => onWay(x) ? x.due : x.day; // the day it belongs to: an order belongs to the day it should come
const listOf = (x) => lists.some((l) => l.id === x.list) ? x.list : 'main'; // an unknown list means the main one
const listField = (id) => id === 'main' ? undefined : id;
const listName = () => lists.find((l) => l.id === current).name;
const emojiOf = (x) => picture(x.name) || (groupOf(x) === 'other' ? '🧺' : GROUPS[groupOf(x)].emoji); // its own, else that of its group, else a basket
const groupOf = (x) => Object.hasOwn(GROUPS, x.cat || '') ? x.cat : guess(x.name);
const inCairo = /Cairo/.test(Intl.DateTimeFormat().resolvedOptions().timeZone);
const money = () => store.get('money') ?? (inCairo ? 'EGP' : '');
const cash = (n) => (n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' ' + money()).trim();
const count = (qty) => /^\d+$/.test(latin(qty || '')) ? Math.min(+latin(qty), 9999) : 1; // "2" multiplies a price, "2 kg" does not
const cost = (x) => Math.round((x.price || 0) * count(x.qty) * 100) / 100;
const sum = (l, f) => Math.round(l.reduce((s, x) => s + (f(x) || 0), 0) * 100) / 100;
const showQty = (q) => /^\d+$/.test(latin(q)) ? '×' + q : q;
const clockText = (t) => new Date(2020, 0, 1, ...t.split(':')).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const dateText = (k, o = { weekday: 'short', day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString(undefined, o);
const nearDay = (k) => ({ 0: 'today', 1: 'tomorrow', '-1': 'yesterday' })[daysBetween(today(), k)];
const dayText = (k) => nearDay(k) || dateText(k); // inside a sentence
const DayText = (k) => dayText(k).replace(/^./, (c) => c.toUpperCase());
const boughtDay = (b) => dayKey(new Date(b.at));
const gotDay = (x) => x.got || dayKey(new Date(bought.findLast((b) => b.id === x.id)?.at || x.at)); // the day it was ticked off
const over = (x) => x.done && gotDay(x) < today(); // bought on an earlier day: no longer on the list
const weekendStart = () => [4, 5, 6].includes(+store.get('weekend')) ? +store.get('weekend') : inCairo ? 5 : 6;
const weekendDays = () => [weekendStart(), (weekendStart() + 1) % 7];
const myName = () => store.get('name') || '';

/* ---------- The shopping friend: its face, moves and voice ---------- */
const animal = () => Object.hasOwn(ANIMALS, store.get('animal') || '') ? store.get('animal') : '🐰';
const friendName = () => ANIMALS[animal()].name.toLowerCase();
const friend = (more) => pal({ kind: animal(), level: levelOf(game.xp), wear: wear(), ...more });
const wear = () => { const w = WEAR.find((x) => x.id === store.get('wear')); return w && w.level <= levelOf(game.xp) ? w.id : ''; };
const asleep = () => { const n = new Date().getHours(); return n >= 23 || n < 6; };
const lonely = () => all.size > 0 && Date.now() - Math.max(...items().map((x) => x.at)) > 4 * DAY;
let sayTimer, faceTimer;
function idleLine() {
  const hour = new Date().getHours(), you = myName() ? ', ' + myName() : '';
  if (hour < 5) return 'Still up' + you + '? Zzz.';
  if (asleep()) return 'Zzz… you can still add things.';
  if (lonely()) return 'I missed you! My basket did too.';
  return (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening') + you + (here().some((x) => !x.done) ? '! What else?' : '! What do we need?');
}
function rest() { clearTimeout(sayTimer); $('says').textContent = idleLine(); face(); }
function say(text, mood) {
  $('says').textContent = text;
  clearTimeout(sayTimer);
  sayTimer = setTimeout(rest, 9000);
  face(mood || 'awake');
}
function face(mood) {
  clearTimeout(faceTimer);
  $('stage').classList.toggle('sleepy', !mood && asleep());
  $('stage').classList.toggle('sad', mood === 'sad' || (!mood && !asleep() && lonely()));
  $('stage').classList.toggle('glad', mood === 'happy');
  if (mood === 'happy') faceTimer = setTimeout(() => $('stage').classList.remove('glad'), 2500);
  if (mood === 'open') { $('stage').classList.add('open'); faceTimer = setTimeout(mouth, 1500); }
}
const mouth = () => $('stage').classList.toggle('open', !!$('new').value.trim());
// One move of the friend in `box`: a do-… class (see styles.css) that is taken off again
const moves = new WeakMap();
function act(box, name, ms) {
  if (calm.matches || !box) return;
  const was = moves.get(box), stop = () => { box.classList.remove('do-' + name, 'cheery'); moves.delete(box); };
  if (was) { clearTimeout(was.timer); was.stop(); void box.offsetWidth; }
  box.classList.add('do-' + name, 'cheery');
  moves.set(box, { stop, timer: setTimeout(stop, ms) });
}
const cheer = (box) => act(box, 'cheer', 820), dance = (box) => act(box, 'dance', 2850);
const seen = (r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight;
// An emoji flies in an arc from a place on the screen into the basket of the friend in `box`
function fly(emoji, from, box, wait, landed) {
  const to = box.querySelector('.p-basket')?.getBoundingClientRect();
  if (calm.matches || !to || !seen(to) || !seen(from)) { landed(); return; }
  const f = h('div', { class: 'fly', 'aria-hidden': 'true' }, emoji), x0 = from.left + from.width / 2 - 17, y0 = from.top + from.height / 2 - 17, x1 = to.left + to.width / 2 - 17, y1 = to.top + to.height * .3, top = Math.min(y0, y1) - 80;
  topmost().append(f);
  const path = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return { transform: 'translate(' + (x0 + (x1 - x0) * t) + 'px,' + ((1 - t) ** 2 * y0 + 2 * t * (1 - t) * top + t * t * y1) + 'px) rotate(' + t * 400 + 'deg) scale(' + (1 + .5 * Math.sin(t * Math.PI) - .3 * t) + ')' }; });
  const a = f.animate(path, { duration: 600, delay: wait, easing: 'cubic-bezier(.4,.1,.7,1)', fill: 'backwards' });
  a.onfinish = a.oncancel = () => { f.remove(); landed(); };
}
const GOT = ['In the basket! What else?', 'Got it!', 'Plop! Safe and sound.', 'Ooh, good one.', 'I’ll remember that.', 'Tucked in. Any more?'];
const CHEERS = ['You got it! High five.', 'One less thing!', 'Boom, bought!', 'Look at you go!', 'Into the bag it goes!'];
let turn = Math.floor(Math.random() * GOT.length);
const inBasket = (id) => [...$('pet').querySelectorAll('.p-thing')].find((t) => petItems[t.dataset.i]?.id === id);
function toss(list, line) { // what was just added flies into the basket
  plop();
  const from = [$('new'), $('new2')].map((f) => f.getBoundingClientRect()).find(seen) || $('new').getBoundingClientRect();
  list.slice(0, 5).forEach((x, i) => {
    const show = (on) => { const t = inBasket(x.id); if (t) { t.style.opacity = on ? '' : 0; t.classList.toggle('new', on); } };
    if (!calm.matches) show(false);
    fly(emojiOf(x), from, $('stage'), i * 110, () => { mouth(); act($('stage'), 'catch', 620); show(true); });
  });
  const taste = !line && TASTES.find(([re]) => re.test(list[0].name));
  say(line || (taste ? pick(taste[1]) : GOT[turn++ % GOT.length]), taste ? taste[2] : 'happy');
}

/* ---------- Sound: a chime for reminders, a plop for the basket ---------- */
let audio;
function sound() {
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (audio.state !== 'running') audio.resume().catch(() => {});
  return audio;
}
// iPhone gives the microphone nothing while the sound is set to play only, so that lasts just as long as the chime
function soundMode(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} }
let chimeTimer;
function forMic(type) { clearTimeout(chimeTimer); audio?.suspend().catch(() => {}); soundMode(type); }
function chime() {
  const a = sound();
  if (!a) return;
  if (ears) return; // never into an open microphone
  soundMode('playback'); // rings with the silent switch on
  clearTimeout(chimeTimer); chimeTimer = setTimeout(() => soundMode('auto'), 1700);
  [659, 784, 988, 1319].forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .16;
    o.frequency.value = f; o.connect(g).connect(a.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    o.start(t); o.stop(t + .75);
  });
}
function plop() {
  const a = store.get('sound') === 'on' && sound();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + .55; // as it lands
  o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(170, t + .13); o.connect(g).connect(a.destination);
  g.gain.setValueAtTime(0, a.currentTime); g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
  o.start(t); o.stop(t + .2);
}
// iPhone allows sound only after a touch
addEventListener('pointerdown', (e) => { if (e.target.closest?.('.mic') || ears) return; if (audio || store.get('sound') === 'on' || items().some((x) => x.time)) sound(); }, { passive: true });

/* ---------- Confetti, messages, sheets ---------- */
const topmost = () => ['party', 'alarm', 'sheet'].map($).find((d) => d.open) || document.body;
let bits = [];
function confetti(n = 110) {
  if (calm.matches) return;
  const c = $('fx'), g = c.getContext('2d'), colors = ['#FFC629', '#E8432E', '#3DBE77', '#2E8BE6', '#9B5DE5', '#FF8FA8'], busy = bits.length;
  topmost().append(c);
  c.width = innerWidth; c.height = innerHeight;
  for (let i = 0; i < n; i++) bits.push({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .4, dx: (Math.random() - .5) * 13, dy: -4 - Math.random() * 11, r: Math.random() * 6, s: 5 + Math.random() * 6, c: pick(colors) });
  if (busy) return;
  let was = performance.now();
  requestAnimationFrame(function draw(now) {
    const k = Math.max(0, Math.min(3, (now - was) / 16.7));
    was = now;
    g.clearRect(0, 0, c.width, c.height);
    for (const b of bits) {
      b.x += b.dx * k; b.y += b.dy * k; b.dy += .32 * k; b.dx *= .99 ** k; b.r += .12 * k;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .65); g.restore();
    }
    bits = bits.filter((b) => b.y < c.height + 20);
    if (bits.length) requestAnimationFrame(draw); else g.clearRect(0, 0, c.width, c.height);
  });
}
let toastTimer, undo;
function toast(text, undoIt) {
  const [t, b] = $('toast').children;
  undo = undoIt;
  t.textContent = text;
  b.hidden = !undoIt;
  topmost().append($('toast'));
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').hidden = true, undoIt ? 7000 : 4000);
}
$('toast').lastChild.onclick = () => { $('toast').hidden = true; undo?.(); say('Phew. Back to how it was.'); redraw?.(); };

let redraw = null; // draws the open sheet again after Undo
let leave = null; // what tapping outside a sheet or pulling it down does, when that isn't just closing it
function sheet(title, kids, acts) {
  const s = $('sheet'), head = h('h2', { id: 'sheet-title', tabIndex: -1 }, title), grab = h('span', { class: 'grab', 'aria-hidden': 'true' });
  redraw = leave = null;
  $('sheet-in').replaceChildren(grab, head, ...real([kids]), h('div', { class: 'acts' }, acts || btn('Done', closeSheet, 'btn go')));
  if (!s.open) s.showModal();
  s.scrollTop = 0;
  head.focus({ preventScroll: true });
  let from = null; // a mouse pulls the handle; a finger can pull anywhere, below
  grab.onpointerdown = (e) => { if (e.pointerType === 'touch') return; from = e.clientY; grab.setPointerCapture(e.pointerId); };
  grab.onpointermove = (e) => { if (from !== null) pullSheet(e.clientY - from); };
  grab.onpointerup = grab.onpointercancel = (e) => {
    if (from === null) return;
    const d = e.clientY - from;
    from = null;
    dropSheet(e.type === 'pointerup' && d > 90);
  };
}
const pullSheet = (d) => { $('sheet').style.transition = 'none'; $('sheet').style.transform = 'translateY(' + Math.max(0, d) + 'px)'; };
const dropSheet = (far) => { $('sheet').style.transition = far ? 'none' : ''; $('sheet').style.transform = ''; if (far) (leave || closeSheet)(); };
const closeSheet = () => $('sheet').close();
const putBack = () => document.body.append($('toast'), $('fx'));
$('sheet').onclick = (e) => { if (e.target === $('sheet') && e.clientY < $('sheet').getBoundingClientRect().top) (leave || closeSheet)(); };
$('sheet').oncancel = (e) => { if (leave) { e.preventDefault(); leave(); } };
$('sheet').onclose = () => { if ($('sheet').open) return; redraw = leave = null; putBack(); $('sheet-in').replaceChildren(); };
$('alarm').onclose = putBack;
const opt = (emoji, label, small, onclick, more) => h('button', { type: 'button', class: 'opt', onclick, ...more }, h('i', { 'aria-hidden': 'true' }, emoji), h('b', { dir: 'auto' }, label), h('small', {}, small || ''));
const seg = (choices, value, onpick) => {
  const box = h('div', { class: 'seg' });
  box.append(...choices.map(([v, t]) => btn(t, (e) => { for (const b of box.children) press(b, b === e.currentTarget); onpick(v); }, '', { ariaPressed: String(v === value) })));
  return box;
};

// iPhone passes a swipe on to the page behind when a sheet has nothing more to scroll; such a swipe stops here
// With the top of the sheet in view, pulling down from anywhere on it moves the sheet and closes it
let touch = [0, 0, 0], pulled = null; // pulled: how far the sheet has been pulled, null when it is not
document.addEventListener('touchstart', (e) => {
  if (pulled !== null) { pulled = null; dropSheet(false); } // a second finger calls it off
  touch = [e.touches[0].clientX, e.touches[0].clientY, e.timeStamp];
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (pulled === null) return;
  const d = pulled;
  pulled = null;
  dropSheet(d > 90 || (d > 35 && d / Math.max(1, e.timeStamp - touch[2]) > .5)); // far enough, or a flick
});
document.addEventListener('touchcancel', () => { if (pulled !== null) { pulled = null; dropSheet(false); } });
document.addEventListener('touchmove', (e) => {
  if (topmost() === document.body || e.touches.length > 1 || !e.cancelable) return;
  const dx = e.touches[0].clientX - touch[0], dy = e.touches[0].clientY - touch[1];
  if (pulled !== null) { e.preventDefault(); pullSheet(pulled = dy); return; }
  if (Math.abs(dx) > Math.abs(dy)) return;
  for (let n = e.target; n?.nodeType === 1 && n !== document.body; n = n.parentNode) {
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY) && (dy < 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return;
  }
  e.preventDefault();
  if (dy > 6 && topmost() === $('sheet') && $('sheet').contains(e.target)) pullSheet(pulled = dy);
}, { passive: false });
// Sheets and the small add box sit above the keyboard
const sight = window.visualViewport;
function aboveKeyboard() {
  const gap = Math.round(innerHeight - sight.height - sight.offsetTop), up = gap > 80 && sight.scale < 1.05, html = document.documentElement;
  html.style.setProperty('--kb', (up ? gap : 0) + 'px');
  html.style.setProperty('--vh', up ? Math.round(sight.height) + 'px' : '100dvh');
  if (up !== html.classList.contains('kb')) { html.classList.toggle('kb', up); if (up && $('sheet').contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' }); }
}
sight?.addEventListener('resize', aboveKeyboard);
sight?.addEventListener('scroll', aboveKeyboard);

/* ---------- Levels ---------- */
const groupOfBought = (b) => Object.hasOwn(GROUPS, b.cat || '') ? b.cat : guess(b.name);
const COUNTS = ['xp', 'total', 'urgent', 'cleared', 'trips', 'wishes'];
function cleanGame(g) {
  const o = { paid: {}, badges: isObj(g?.badges) ? g.badges : {} }; // badges were shown until version 22
  for (const k of COUNTS) o[k] = Math.min(1e7, Math.max(0, Math.floor(+g?.[k]) || 0));
  for (const k of Object.keys(isObj(g?.paid) ? g.paid : {}).slice(-1500)) o.paid[k] = 1;
  return o;
}
let game = store.json('game', isObj, null);
if (game) game = cleanGame(game);
else { // credit for what was bought before levels existed, without a fuss
  game = cleanGame({ xp: bought.length * 10, total: bought.length });
  for (const x of items()) if (x.done) game.paid[x.id + '|' + x.at] = 1;
  keep.game();
}
const parties = [];
function earn(xp, wait = 500) { // the totals are already counted; adds the XP and lines up a party for a new level
  const was = levelOf(game.xp);
  game.xp += xp;
  const paid = Object.keys(game.paid), now = levelOf(game.xp);
  for (const k of paid.slice(0, Math.max(0, paid.length - 1500))) delete game.paid[k];
  if (now > was) {
    const w = WEAR.find((x) => x.level > was && x.level <= now), grew = stageOf(now) > stageOf(was);
    parties.push({ wear: w?.id, level: now, text: [grew && ['', 'It hatched! Say hello to your little ' + friendName() + '.', 'Your ' + friendName() + ' is all grown up!', 'Your ' + friendName() + ' is a superhero now!'][stageOf(now)], w && 'New outfit: ' + w.name.toLowerCase() + '.'].filter(Boolean).join(' ') || 'Your ' + friendName() + ' is proud of you.' });
  }
  keep.game();
  if (parties.length) setTimeout(nextParty, wait);
}
function nextParty() {
  if (!parties.length || $('party').open) return;
  const p = parties.shift(), done = () => $('party').close();
  const box = h('div', { svg: friend({ wear: p.wear || wear(), items: petItems.map((x) => x.e) }) });
  $('party').replaceChildren(box,
    h('p', { class: 'muted' }, 'Level ' + p.level), h('h2', { id: 'party-title' }, titleOf(p.level)), h('p', {}, p.text),
    h('div', { class: 'seg' }, p.wear && btn('Wear it', () => { store.set('wear', p.wear); render(); done(); }, '', { ariaPressed: 'true' }), btn(p.wear ? 'Later' : 'Nice!', done, '')));
  $('party').showModal();
  confetti();
  p.wear ? act(box, 'wear', 950) : cheer(box);
}
$('party').onclose = () => { putBack(); setTimeout(nextParty, 250); };

/* ---------- Buying ---------- */
function setDone(x, done) {
  if (!done) {
    // A repeating thing that is ticked back simply returns early; anything else was a mistake, so its line goes too
    if (!x.back) { const i = bought.findLastIndex((b) => b.id === x.id); bought = bought.filter((_, j) => j !== i); keep.bought(); }
    patch(x, { done: false, back: undefined, got: undefined, ...(x.back && { at: Date.now(), day: undefined, time: undefined }) });
    say('Back on the list it goes.');
    return;
  }
  const line = { id: x.id, name: x.name, at: Date.now(), cat: groupOf(x), ...(x.qty && { qty: x.qty }), ...(cost(x) && { cost: cost(x) }), ...(x.wish && { wish: true }) };
  bought = [...bought, line];
  keep.bought();
  const from = x.day || today(), date = x.rep?.[0] === 'm' ? x.date || fromKey(from).getDate() : undefined; // the date a monthly thing belongs to
  const back = x.rep ? nextTime(x.rep, from, date) : undefined;
  const unbuy = patch(x, { done, back, date, got: today(), ordered: undefined, due: undefined });
  // Each thing pays once; emptying a list of three or more pays extra once a day
  const mates = items().filter((y) => !y.wish && !over(y) && listOf(y) === listOf(x)), once = x.id + '|' + x.at, sweepKey = 'clear|' + listOf(x) + '|' + today();
  const fresh = !game.paid[once], sweep = !x.wish && mates.length >= 3 && mates.every((y) => y.done || onWay(y)) && !game.paid[sweepKey];
  const xp = (fresh ? (x.urgent ? 15 : x.low ? 5 : 10) : 0) + (sweep ? 25 : 0);
  if (fresh) { game.paid[once] = 1; game.total++; if (x.urgent) game.urgent++; if (x.wish) game.wishes++; }
  if (sweep) { game.paid[sweepKey] = 1; game.cleared++; confetti(160); }
  if (xp) { earn(xp, sweep && !calm.matches ? 2900 : 500); render(); } // after the dance
  say(sweep ? 'All bought! Happy dance!' : x.wish ? 'A wish came true!' : pick(CHEERS), 'happy');
  inBasket(x.id)?.classList.add('got');
  sweep ? dance($('stage')) : cheer($('stage'));
  toast((onWay(x) ? 'It’s here: ' : 'Bought ') + x.name + (xp ? ' · +' + xp + ' XP' : '') + (back ? ' · back ' + dayText(back) : ''), () => { bought = bought.filter((b) => b !== line); keep.bought(); unbuy(); });
}
function wake() { // a new day: things that repeat come back, and what was bought before today leaves the list (it stays in Bought history)
  const trip = tripNow(), out = trip && Date.now() - trip.start < DAY / 2; // never in the middle of a shopping trip
  const due = items().filter((x) => x.done && x.rep && x.back && x.back <= today()), gone = out ? [] : items().filter((x) => over(x) && !x.wish && !x.back);
  for (const x of gone) { const old = past.get(keyOf(x.name)) || {}; remember(x.name, Object.fromEntries(['cat', 'price', 'note', 'link', 'photo'].filter((k) => x[k] && !old[k]).map((k) => [k, x[k]]))); } // its details are there the next time
  const list = [...due.map((x) => [x.id, data({ ...x, done: false, day: x.back, back: undefined, got: undefined, at: Date.now() })]), ...gone.map((x) => [x.id, null])];
  if (list.length) change(list);
  return list.length;
}

/* ---------- Photos: too big for localStorage, so they sit in IndexedDB as small JPEG data URLs ---------- */
const photoCache = new Map();
const photos = {
  db: null,
  run(mode, fn) {
    this.db ||= new Promise((ok, no) => {
      const q = indexedDB.open('munchie', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('photos');
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error);
    });
    return this.db.then((db) => new Promise((ok, no) => {
      const tx = db.transaction('photos', mode), q = fn(tx.objectStore('photos'));
      tx.oncomplete = () => ok(q.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    }));
  },
  async get(id) {
    if (!photoCache.has(id)) { const url = await this.run('readonly', (s) => s.get(id)); if (url) photoCache.set(id, url); }
    return photoCache.get(id);
  },
  async put(id, url) { await this.run('readwrite', (s) => s.put(url, id)); photoCache.set(id, url); },
  async tidy() { // drop photos that nothing uses any more; only at start, so Undo keeps working
    const used = new Set([...items(), ...past.values(), ...removed.map((r) => r.item)].map((x) => x.photo));
    for (const id of await this.run('readonly', (s) => s.getAllKeys())) if (!used.has(id)) await this.run('readwrite', (s) => s.delete(id));
  }
};
async function shrink(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .75);
  } finally { URL.revokeObjectURL(url); }
}
