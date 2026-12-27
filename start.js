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
  sheet('Meet your new shopping buddy', h('div', { class: 'tour' }, pet, h('p', {}, 'The Joy animals carry your basket now. Your list, level, badges and outfits are all still here. Who’s coming along?'), animals(() => {
    pet.innerHTML = friend({ items: petItems.map((x) => x.e) });
    act(pet, 'hello', 1650);
    for (const b of $('sheet').querySelectorAll('[data-animal]')) press(b, b.dataset.animal === animal());
    render();
  })), btn('Let’s go!', closeSheet, 'btn go'));
  act(pet, 'hello', 1650);
}
function prompts() {
  if (document.hidden || topmost() !== document.body || document.activeElement?.matches('input,textarea,select') || tripNow()) return;
  const now = today(), d = new Date(), clock = pad(d.getHours()) + ':' + pad(d.getMinutes()), live = items().filter((x) => !x.wish && !x.done && !onWay(x));
  if (!store.get('met')) { store.set('met', '1'); newFriend(); return; }
  const once = (k, v = now) => store.get(k) !== v && store.set(k, v), due = (k) => store.get(k) && clock >= store.get(k);
  if (due('brief') && d.getHours() < 17 && once('briefed') && briefCard(live)) return;
  if (due('wrap') && once('wrapped') && wrapCard(live)) return;
  const lastWeek = addDays(weekStart(now), -7), lastMonth = addMonths(now.slice(0, 7) + '-01', -1).slice(0, 7);
  if (d.getDay() === 6 && bought.some((b) => boughtDay(b) >= lastWeek && boughtDay(b) < weekStart(now)) && once('recap')) { weekSheet(lastWeek); return; }
  if (d.getDate() <= 3 && bought.some((b) => boughtDay(b).startsWith(lastMonth)) && once('month', lastMonth)) { monthSheet(lastMonth); return; }
  if (d.getDay() === 0 && live.length >= 3 && Date.now() - (+store.get('backed') || 0) > 6 * DAY && once('nudge'))
    sheet('Save a backup?', muted('It’s Sunday, and your list lives only on this phone. A backup takes two taps.'), [btn('Not today', closeSheet), btn('Back up', exportSheet, 'btn go')]);
}
function briefCard(live) {
  const now = today(), due = live.filter((x) => x.day === now).sort(byTime), late = overdue(), parcels = items().filter((x) => onWay(x) && x.due === now).length, wishes = items().filter((x) => x.wish && !x.done), soon = wishes.filter((x) => x.by === now.slice(0, 7)), idea = !soon.length && wishes.length && Math.random() < .5 && pick(wishes);
  if (!due.length && !late.length && !soon.length && !parcels) return false;
  sheet((new Date().getHours() < 12 ? 'Good morning' : 'Hello') + (myName() ? ', ' + myName() : ''), [big(due.length, due.length === 1 ? 'thing to buy today' : 'things to buy today', [parcels && '📦 ' + plural(parcels, 'order') + ' should arrive today', late.length && plural(late.length, 'thing') + ' left from earlier days', soon.length && '💫 ' + plural(soon.length, 'wish', 'wishes') + ' for this month', idea && '💫 From your wishes: ' + idea.name + '?']),
    due.length > 0 && h('div', { style: 'margin-top:12px' }, opts(due.slice(0, 6).map((x) => mini(x, x.time && clockText(x.time)))))], [late.length ? btn('Leftovers to today', () => bring(late)) : '', btn('Let’s go!', closeSheet, 'btn go')].filter(Boolean));
  return true;
}
function wrapCard(live) {
  const now = today(), got = bought.filter((b) => boughtDay(b) === now), left = live.filter((x) => x.day === now), spent = sum(got, (b) => b.cost);
  if (!got.length && !left.length) return false;
  sheet('Evening wrap-up', big(got.length, got.length === 1 ? 'thing bought today' : 'things bought today', [spent && '💰 About ' + cash(spent), left.length ? plural(left.length, 'thing') + ' still planned for today' : 'Nothing left for today. Well done!']),
    left.length ? [btn('Leave them', closeSheet), btn('Move to tomorrow', () => { closeSheet(); moveTo(left, addDays(now, 1), 'Moved to tomorrow'); }, 'btn go')] : btn('Good night', closeSheet, 'btn go'));
  return true;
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
let looked = 0;
async function lookForUpdate() {
  if (/^http/.test(location.protocol) && !document.hidden && Date.now() - looked > 60000) {
    looked = Date.now();
    try {
      const r = await fetch('./?check=' + looked, { cache: 'no-store' }), m = r.ok && (await r.text()).match(/<meta name="version" content="(\d+)">/);
      if (m && +m[1] > +VERSION) $('update').hidden = false;
    } catch {}
  }
  return !$('update').hidden;
}
$('update').lastChild.onclick = () => location.reload();

/* ---------- Start ---------- */
const SPARKS = ['Eat before you shop. Hungry baskets get full.', 'Check the fridge first. You may already have it.', 'Something you buy a lot? Let it repeat and forget about it.', 'If it can wait a week, let it wait in Wishes.', 'Add the price once and I’ll remember it.', 'Snap a photo of the empty pack. No more wrong brand.', 'A short list is a fast trip.', 'You can paste a whole list from a chat. I’ll sort it out.'];
$('spark').textContent = '💡 ' + SPARKS[daysBetween('2026-01-01', today()) % SPARKS.length];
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

function takeLink() { // a transfer link was opened: …/#import=MU2.…
  const m = location.hash.match(/^#import=(.+)$/);
  if (!m) return false;
  history.replaceState(null, '', location.pathname);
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
    if (!day) week = weekStart(seenDay);
    if (!wake()) render();
    rest();
  }
  checkAlarms();
}
setInterval(tick, 10000);
setTimeout(tick, 1500);
setInterval(takeBasket, 60000);
setTimeout(takeBasket, 1600);
setInterval(lookForUpdate, 15 * 60000);
lookForUpdate();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); lookForUpdate(); takeBasket(); setTimeout(prompts, 600); } });
// The app is open twice (two browser tabs): what the other one saved is read again, so neither writes over it
addEventListener('storage', (e) => {
  const read = { items: () => all = readItems(), history: () => past = readPast(), bought: () => bought = readBought(), removed: () => removed = readRemoved(), lists: () => lists = readLists(), stores: () => stores = readStores(), game: () => game = cleanGame(store.json('game', isObj, game)) }[e.key?.replace('munchie-', '')];
  if (read) { read(); render(); }
});
