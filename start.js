// Reminders, cards that open by themselves, the welcome tour, updates, and starting up.

/* ---------- Reminders: they ring while the app is open ---------- */
const rang = new Map(Object.entries(store.json('fired', isObj, {}))); // item id -> 'day|time|when it last rang'
function checkAlarms() {
  if (store.get('alarm') === 'off' || $('alarm').open || $('party').open) return;
  const now = Date.now();
  const x = items().filter((y) => !y.done && !y.wish && !onWay(y) && y.day && y.time).find((y) => {
    const at = fromKey(y.day), [d, t, last] = (rang.get(y.id) || '').split('|');
    at.setHours(...y.time.split(':'));
    if (now < at || now - at > 12 * 36e5) return false;
    return d !== y.day || t !== y.time || (y.nag && now - last > 5 * 6e4);
  });
  if (!x) return;
  rang.set(x.id, x.day + '|' + x.time + '|' + now);
  for (const id of rang.keys()) if (!all.has(id)) rang.delete(id);
  store.set('fired', JSON.stringify(Object.fromEntries(rang)));
  const close = () => $('alarm').close();
  const later = (d) => () => { const k = dayKey(d), time = pad(d.getHours()) + ':' + pad(d.getMinutes()), y = get(x.id); close(); if (y) { patch(y, { day: k, time }); toast('Okay, ' + dayText(k) + ' at ' + clockText(time)); } };
  const soon = new Date(now + 10 * 6e4), evening = fromKey(today()), morning = fromKey(addDays(today(), 1));
  evening.setHours(19); morning.setHours(9);
  $('alarm').replaceChildren(h('div', { class: 'open', svg: friend({ items: [emojiOf(x)] }) }), h('p', { class: 'muted' }, 'Time to buy'), h('h2', { id: 'alarm-title', dir: 'auto' }, x.name + (x.qty ? ' ' + showQty(x.qty) : '')), h('p', { dir: 'auto' }, x.note || ''),
    h('div', { class: 'seg' }, btn('Got it!', () => { const y = get(x.id); close(); if (y) setDone(y, true); }, '', { ariaPressed: 'true' }), btn('In 10 minutes', later(soon), ''), evening > soon && btn('This evening', later(evening), ''), btn('Tomorrow morning', later(morning), ''), btn('Close', close, '')));
  $('alarm').showModal();
  chime();
}

/* ---------- Cards that open by themselves: one at a time, never over something else ---------- */
function newFriend() { // once, for a list that is older than the animals
  const pet = h('div', { class: 'glad', svg: friend({ items: petItems.map((x) => x.e) }) });
  sheet('Meet your new shopping buddy', h('div', { class: 'tour' }, pet, h('p', {}, 'The Joy animals carry your basket now. Your list, level and outfits are all still here. Who’s coming along?'), animals(() => {
    pet.innerHTML = friend({ items: petItems.map((x) => x.e) });
    act(pet, 'hello', 1650);
    for (const b of $('sheet').querySelectorAll('[data-animal]')) press(b, b.dataset.animal === animal());
    render();
  })), btn('Let’s go!', closeSheet, 'btn go'));
  act(pet, 'hello', 1650);
}
function prompts() {
  if (document.hidden || ears || topmost() !== document.body || document.activeElement?.matches('input,textarea,select') || tripNow()) return;
  const now = today(), d = new Date(), live = items().filter((x) => !x.wish && !x.done && !onWay(x));
  if (!store.get('met')) { store.set('met', '1'); newFriend(); return; }
  if (d.getDay() === 0 && live.length >= 3 && Date.now() - (+store.get('backed') || 0) > 6 * DAY && store.get('nudge') !== now && store.set('nudge', now))
    sheet('Save a backup?', muted('It’s Sunday, and your list lives only on this phone. A backup takes two taps.'), [btn('Not today', closeSheet), btn('Back up', exportSheet, 'btn go')]);
}
/* ---------- Welcome ---------- */
const TOUR = [
  ['Drop in a thought', 'Type it the way you’d say it: “eggs x12 tomorrow”, “coffee every 2 weeks”, “mug 150 EGP”.', 'open'],
  ['Swipe or tap', 'Tap the circle when you’ve bought it. Swipe left to delete it, right when you need it now. Tap its name to change it.', ''],
  ['Off to the store', 'Tap Shop and everything pops up as a big picture. Tap one when it’s in your basket. Things for one day live in Wishes.', ''],
  ['Watch me grow', 'Everything you buy earns XP. Level up and I hatch, grow and get new outfits.', 'happy']
];
const TOURED = ['🥛', '🥚', '🍓', '🍞', '🧀', '🥕', '🍌', '🍫'];
function tour(step) {
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: TOUR.length + 1 }, (_, i) => h('i', { class: i === step ? 'on' : '' }))), last = step === TOUR.length;
  if (step) {
    const [title, text, mood] = TOUR[step - 1];
    sheet(title, h('div', { class: 'tour' }, h('div', { class: mood === 'happy' ? 'glad' : mood, svg: friend({ wear: last ? 'party' : wear(), items: TOURED.slice(0, step * 2) }) }), h('p', {}, text), dots), [btn('Back', () => tour(step - 1)), btn(last ? 'Let’s go!' : 'Next', () => last ? closeSheet() : tour(step + 1), 'btn go')]);
    return;
  }
  const next = () => { store.set('name', tidy(name.value)); rest(); tour(1); };
  const name = h('input', { id: 't-name', class: 'field', dir: 'auto', maxLength: 30, autocomplete: 'given-name', placeholder: 'What should I call you?', 'aria-label': 'Your name', value: myName(), onkeydown: (e) => { if (e.key === 'Enter') next(); } });
  const pet = h('div', { class: 'glad', svg: friend() }), choose = () => { // drawn again in place, so a typed name stays
    pet.innerHTML = friend();
    act(pet, 'hello', 1650);
    for (const b of $('sheet').querySelectorAll('[data-animal]')) press(b, b.dataset.animal === animal());
    render();
  };
  sheet('Hi! Who’s carrying your basket?', h('div', { class: 'tour' }, pet, h('p', {}, firstRun ? 'I keep your shopping thoughts safe, so you don’t forget them.' : 'Your list is safe, right where you left it.'), animals(choose), name, dots), [btn('Skip', closeSheet), btn('Next', next, 'btn go')]);
}
$('install').hidden = !/iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.standalone || matchMedia('(display-mode: standalone)').matches || store.get('install') === 'no';
$('install').lastChild.onclick = () => { store.set('install', 'no'); $('install').hidden = true; };

/* ---------- Updates: compare this page's version with the one online ---------- */
const VERSION = document.querySelector('meta[name=version]').content;
let looked = 0, newest = 0, openedAt = Date.now(), touchedAt = 0;
addEventListener('pointerdown', () => touchedAt = Date.now(), { passive: true, capture: true });
async function lookForUpdate() {
  if (/^http/.test(location.protocol) && !document.hidden && Date.now() - looked > 60000) {
    looked = Date.now();
    try {
      const r = await fetch('./?check=' + looked, { cache: 'no-store' }), m = r.ok && (await r.text()).match(/<meta name="version" content="(\d+)">/);
      if (m) newest = +m[1];
    } catch {}
  }
  if (newest <= +VERSION) return false;
  renew();
  return true;
}
// Just opened, or just back: the new version comes by itself. Later on, or with something half done, the bar asks instead.
const idle = () => free() && !fetching && $('toast').hidden && !document.activeElement?.matches('input,textarea,select') && Date.now() - touchedAt > 1500;
function renew() {
  const [v, at] = (store.get('renewed') || '').split(' '), again = +v === newest && Date.now() - at < 10 * 60000; // it didn't come last time: no going round in circles
  if (document.hidden) return;
  if (!again && Date.now() - openedAt < 15000) {
    if (idle() && store.set('renewed', newest + ' ' + Date.now())) { location.reload(); return; }
    clearTimeout(renew.timer); renew.timer = setTimeout(renew, 500);
    if (Date.now() - openedAt < 3000) return; // no bar yet, it is likely to go by itself
  }
  $('update').hidden = false;
}
$('update').lastChild.onclick = () => location.reload();

/* ---------- Start ---------- */
$('splash-pet').innerHTML = friend({ items: petItems.map((x) => x.e) });
$('splash-pet').className = 'glad';
if (store.get('opened') === today()) $('splash').className = 'again'; // the long hello comes once a day
store.set('opened', today());
setTimeout(() => $('splash').remove(), 1200);
paint();
wake();
go('list');
typed(store.get('draft') || '');
rest();
if (location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
photos.tidy().catch(() => {});
navigator.storage?.persist?.().catch(() => {});

function takeLink() { // a transfer link from an earlier version was opened: …/#import=MU2.…
  const m = location.hash.match(/^#import=(.+)$/);
  if (!m) return false;
  history.replaceState(null, '', location.pathname);
  openedAt = 0; // no new version in the middle of this
  store.set('welcome', '5');
  setTimeout(() => takeText(m[1]), 900);
  return true;
}
addEventListener('hashchange', takeLink);
if (!takeLink()) {
  if (store.get('welcome')) setTimeout(prompts, 1100);
  else setTimeout(() => { store.set('welcome', '5'); store.set('met', '1'); tour(0); }, 1000);
}
let seenDay = today();
function tick() {
  if (document.hidden) return;
  if (seenDay !== today()) { // midnight went by
    seenDay = today();
    if (!wake()) render();
    rest();
  }
  checkAlarms();
}
setInterval(tick, 10000);
setTimeout(tick, 1500);
setInterval(takeBasket, 60000);
setTimeout(takeBasket, 1600);
if ((store.get('renewed') || '').split(' ')[0] === VERSION) { store.set('renewed', null); setTimeout(() => toast('Basket Joy is up to date now'), 1300); }
setInterval(lookForUpdate, 15 * 60000);
lookForUpdate();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { openedAt = Date.now(); tick(); lookForUpdate(); takeBasket(); setTimeout(prompts, 600); } });
// The app is open twice (two browser tabs): what the other one saved is read again, so neither writes over it
addEventListener('storage', (e) => {
  const read = { items: () => all = readItems(), history: () => past = readPast(), bought: () => bought = readBought(), removed: () => removed = readRemoved(), lists: () => lists = readLists(), stores: () => stores = readStores(), game: () => game = cleanGame(store.json('game', isObj, game)) }[e.key?.replace('munchie-', '')];
  if (read) { read(); render(); }
});
