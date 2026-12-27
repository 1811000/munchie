// Online shopping: opens a store already searching for a thing, and keeps track of what is ordered until it arrives.
// {q} in an address is the thing's name. Talabat has no link that opens a search, so the name is copied to paste there.
const KNOWN_STORES = [
  { name: 'Amazon.eg', url: 'https://www.amazon.eg/s?k={q}', sells: 'rest' },
  { name: 'Talabat', url: 'https://www.talabat.com/egypt', sells: 'food' },
  { name: 'Jumia', url: 'https://www.jumia.com.eg/catalog/?q={q}', sells: 'rest' },
  { name: 'Google Shopping', url: 'https://www.google.com/search?udm=28&q={q}', sells: 'rest' }
];
const APPS = /iPhone|iPad|iPod/.test(navigator.userAgent) ? { Talabat: 'talabat://' } : {}; // opens the app itself; the address comes from Talabat's own pages, which give none for a search
const isStore = (s) => named(s) && typeof s.url === 'string' && /^https:/.test(safeLink(s.url.replace('{q}', 'x')));
const SELLS = { food: '🥕 Daily shopping', rest: '🛍️ Other things', '': 'Everything' };
const readStores = () => store.json('stores', (l) => Array.isArray(l) && l.every(isStore), KNOWN_STORES.slice(0, 2)).filter((s) => !s.url.startsWith('https://www.noon.com/egypt-en/search/')) // version 8 started with Noon, which was not wanted
  .map((s) => ({ ...s, sells: Object.hasOwn(SELLS, s.sells ?? '?') ? s.sells : KNOWN_STORES.find((k) => k.name === s.name)?.sells || '' }));
let stores = readStores(); // the first one is the favorite
const keepStores = () => { store.set('stores', JSON.stringify(stores)); render(); };
const storesFor = (x) => { // food, care and cleaning go to the daily stores and the rest to the others; with no such store, all of them
  const kind = isDaily(groupOf(x), x.name) ? 'food' : 'rest', fit = stores.filter((s) => !s.sells || s.sells === kind);
  return fit.length ? fit : stores;
};
const storeLink = (s, x) => APPS[s.name] || s.url.replace('{q}', encodeURIComponent(x.name));
const comes = (x) => x.due === today() ? 'comes today' : x.due < today() ? 'should be here by now' : 'comes ' + dayText(x.due);
const orderText = (x) => [x.shop, x.due ? comes(x) : 'on the way'].filter(Boolean).join(' · ');
let visited = ''; // the store opened last, so the order form can guess it

// Runs on the tap that opens a store; the link itself does the opening
function openStore(s, x) {
  visited = s.name;
  if (!APPS[s.name] && s.url.includes('{q}')) return;
  navigator.clipboard?.writeText(x.name).then(() => toast('“' + x.name + '” is copied. Paste it in ' + s.name + '’s search.'), () => {});
}
function findSheet(x) {
  const list = storesFor(x), daily = isDaily(groupOf(x), x.name), other = stores.find((s) => !list.includes(s));
  const swap = other && btn('Find it on ' + other.name + ' instead', () => { // wrong guess: correcting it changes the group of the item too
    const y = get(x.id);
    if (!y) return;
    patch(y, { cat: isDaily(guess(y.name), y.name) !== daily ? undefined : daily ? 'web' : 'food' });
    findSheet(get(x.id));
  }, 'btn solo');
  const go = (s, i) => h('a', { class: 'opt', href: storeLink(s, x), target: APPS[s.name] ? null : '_blank', rel: 'noopener noreferrer', onclick: () => openStore(s, x) },
    h('i', { 'aria-hidden': 'true' }, i || list.length < 2 ? '🏬' : '⭐'), h('b', { dir: 'auto' }, s.name), h('small', {}, APPS[s.name] ? 'Opens the app, name copied' : s.url.includes('{q}') ? 'Search' : 'Copies the name'));
  sheet('Find it online', [h('p', { dir: 'auto', class: 'muted', style: 'margin-bottom:10px' }, x.name), list.length ? opts(list.map(go)) : muted('You have no stores yet.'), swap, btn('Choose stores', () => storesSheet(x), 'btn solo')],
    [btn('Close', closeSheet), btn('📦 I ordered it', () => { const y = get(x.id); if (y) orderSheet(y, visited); else closeSheet(); }, 'btn go')]);
}
function storesSheet(x) {
  const err = errLine(), site = h('input', { id: 'st-new', class: 'field', dir: 'auto', maxLength: 200, autocomplete: 'off', autocapitalize: 'off', inputMode: 'url', placeholder: 'ikea.com', 'aria-label': 'Website of a store' });
  const add = (s) => { stores = [...stores, s]; keepStores(); storesSheet(x); };
  const typedSite = (e) => {
    e.preventDefault();
    const url = safeLink(site.value);
    if (!url) { err.textContent = 'Type the store’s website, like ikea.com.'; return; }
    const { hostname, pathname } = new URL(url), at = hostname.replace(/^www\./, '') + pathname.replace(/\/$/, ''), name = at.slice(0, 40);
    if (stores.some((s) => keyOf(s.name) === keyOf(name))) { err.textContent = 'You already have ' + name + '.'; return; }
    add({ name, url: 'https://www.google.com/search?q=' + encodeURIComponent('site:' + at + ' ') + '{q}', sells: '' }); // works for any store: Google searches just that site
  };
  const missing = KNOWN_STORES.filter((k) => !stores.some((s) => s.name === k.name));
  sheet('Your stores', [muted('Tap a store to make it your favorite. The button beside it says what it is for: 🥕 food, care and cleaning, 🛍️ other things, or both.', 'margin-bottom:10px'),
    stores.length > 0 && opts(stores.map((s, i) => h('div', { class: 'opt', style: 'padding:0 6px 0 0' },
      opt(i ? '🏬' : '⭐', s.name, '', () => { stores = [s, ...stores.filter((y) => y !== s)]; keepStores(); storesSheet(x); }, { ariaPressed: String(!i), 'aria-label': s.name + (i ? ', make it your favorite' : ', your favorite') }),
      btn(s.sells ? SELLS[s.sells].split(' ')[0] : '🥕🛍️', () => { const k = Object.keys(SELLS); stores = stores.map((y) => y === s ? { ...s, sells: k[(k.indexOf(s.sells) + 1) % k.length] } : y); keepStores(); storesSheet(x); }, 'btn', { 'aria-label': s.name + ' sells ' + SELLS[s.sells] + ', change' }),
      btn('✕', () => { stores = stores.filter((y) => y !== s); keepStores(); storesSheet(x); }, 'round', { 'aria-label': 'Remove ' + s.name })))),
    missing.length > 0 && [h3('Add'), h('div', { class: 'seg' }, missing.map((s) => btn('+ ' + s.name, () => add(s), '')))],
    h3('Another store'), h('form', { class: 'with', onsubmit: typedSite }, site, h('button', { class: 'btn' }, 'Add')), err],
  btn('Done', () => x ? findSheet(x) : closeSheet(), 'btn go'));
}

/* ---------- Orders: a thing with an `ordered` day is on the way until it is ticked off ---------- */
function orderSheet(x, from) {
  const near = [['', 'Not sure'], [today(), 'Today'], [addDays(today(), 1), 'Tomorrow'], [addDays(today(), 3), 'In 3 days'], [addDays(today(), 7), 'In a week']];
  let shop = from || x.shop || storesFor(x)[0]?.name || '', due = x.due || '';
  const names = [...new Set([...stores.map((s) => s.name), shop].filter(Boolean))], box = h('div');
  const day = h('input', { id: 'o-day', type: 'date', class: 'field', onchange: () => { due = isDay(day.value) ? day.value : ''; draw(); } });
  const draw = () => { day.value = due; box.replaceChildren(seg(near, due, (v) => { due = v; day.value = v; })); };
  draw();
  sheet(x.ordered ? 'Change the order' : 'You ordered it', [h('p', { dir: 'auto', class: 'muted' }, x.name), h3('From'), seg([...names.map((n) => [n, n]), ['', 'Somewhere else']], shop, (v) => { shop = v; }), h3('When should it come?'), box, h('label', { class: 'f' }, 'Or pick the day', day)],
    [btn('Cancel', closeSheet), btn('Save', () => {
      const y = get(x.id);
      closeSheet();
      if (!y) return;
      const z = { ...y, ordered: y.ordered || today(), shop, due, ...(y.wish && { wish: undefined, by: undefined, list: listField(current) }) };
      toast('📦 ' + x.name + ' · ' + orderText(z), change([[y.id, data(z)]]));
      show(y.id);
      say('Ooh, a parcel! I’ll watch the door.', 'happy');
    }, 'btn go')]);
}
const orderCard = (x, first) => { // on top of the edit sheet of something that is on the way
  const then = (fn) => async () => { if (await first()) fn(get(x.id)); };
  return h('div', { class: 'big', style: 'padding:14px 16px' }, h('p', { style: 'font-weight:800' }, '📦 ' + orderText(x)), muted('Ordered ' + dayText(x.ordered)),
    h('div', { class: 'seg', style: 'margin-top:10px' }, btn('It arrived', then((y) => setDone(y, true)), '', { ariaPressed: 'true' }), btn('Change', then((y) => orderSheet(y)), ''), btn('Not ordered', then((y) => toast('Back on the list: ' + y.name, patch(y, { ordered: undefined, due: undefined }))), '')));
};
// "I ordered the headphones from Noon"
function orderTold({ name, from }) {
  let x = findTold({ name });
  if (!x) { feed([parse(name)]); x = here().find((y) => !y.done && keyOf(y.name) === keyOf(parse(name).name)); }
  const s = from && stores.find((y) => keyOf(y.name).startsWith(keyOf(from)));
  if (x) orderSheet(x, s ? s.name : from ? from[0].toUpperCase() + from.slice(1, 40) : '');
}
