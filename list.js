// The four pages (List, Plan, Wishes, and your animal), the add box and the microphone.
let view = 'list', day = '', week = weekStart(today()), filter = 'all', folded = store.get('fold') !== 'off';
const here = () => items().filter((x) => !x.wish && listOf(x) === current && (!day || dayOf(x) === day));
const sorting = () => store.get('sort') !== 'off';
const byTime = (a, b) => (a.day || '9').localeCompare(b.day || '9') || (a.time || '99').localeCompare(b.time || '99') || !!a.low - !!b.low || b.at - a.at;
const overdue = () => items().filter((x) => !x.wish && !x.done && !onWay(x) && x.day && x.day < today()).sort(byTime);

/* ---------- One item ---------- */
const rows = new Map();
function makeRow(id) {
  const q = (s) => li.querySelector(s), withMe = (fn) => () => { const x = get(id); if (x) fn(x); };
  const li = h('li', { class: 'item' }, h('span', { class: 'swipe', 'aria-hidden': 'true' }), h('div', { class: 'row' },
    h('button', { type: 'button', class: 'tick', onclick: withMe((x) => setDone(x, !x.done)) }, h('i', { 'aria-hidden': 'true' }, '✓')),
    h('button', { type: 'button', class: 'body', onclick: withMe(editSheet) }, h('span', { class: 'name', dir: 'auto' }), ' ', h('span', { class: 'qty' }), h('span', { class: 'info', dir: 'auto' })),
    h('a', { class: 'link', target: '_blank', rel: 'noopener noreferrer', svg: ICON.link }),
    h('button', { type: 'button', class: 'pic', onclick: withMe((x) => photoSheet(x, q('.pic img').src)) }, h('img', { alt: '' })),
    h('span', { class: 'badge', 'aria-hidden': 'true' })));
  // Swipe left: delete. Swipe right: need it now.
  const row = q('.row');
  let start = null, dx = 0, swiped = false, began = 0;
  const reset = () => { start = null; dx = 0; row.style.transform = ''; li.classList.remove('left', 'right'); };
  row.onpointerdown = (e) => { swiped = false; began = e.timeStamp; if (e.pointerType !== 'mouse' && e.isPrimary) start = [e.clientX, e.clientY]; };
  row.onpointermove = (e) => {
    if (!start || !e.isPrimary) return;
    const d = e.clientX - start[0], x = get(id);
    if (!x || (!dx && (Math.abs(d) < 12 || Math.abs(d) < Math.abs(e.clientY - start[1])))) return;
    if (!swiped) { swiped = true; row.setPointerCapture(e.pointerId); }
    dx = x.done ? Math.min(0, d) : d;
    q('.swipe').textContent = dx < 0 ? '🗑️ Delete' : x.urgent ? 'Not urgent' : 'Need it now';
    row.style.transform = 'translateX(' + dx + 'px)';
    li.classList.toggle('right', dx > 0);
    li.classList.toggle('left', dx < 0);
  };
  row.onpointerup = (e) => {
    const d = dx, x = get(id), flick = Math.abs(d) > 35 && Math.abs(d) / Math.max(1, e.timeStamp - began) > .5; // px per ms
    if (x && d < 0 && (d < -90 || flick) && !calm.matches) { // it glides out first
      start = null; dx = 0;
      const gone = () => { reset(); const now = get(id); if (now) discard(now); };
      row.animate([{ transform: 'translateX(' + d + 'px)' }, { transform: 'translateX(-105%)' }], { duration: 150, easing: 'ease-in' }).onfinish = gone;
      return;
    }
    reset();
    if (!x || (Math.abs(d) < 90 && !flick)) return;
    if (d < 0) discard(x);
    else { patch(x, { urgent: !x.urgent, low: undefined }); show(id); say(x.urgent ? 'Okay, no rush.' : 'Need it now? I’m on it!'); }
  };
  row.onpointercancel = reset;
  row.addEventListener('click', (e) => { if (swiped) { swiped = false; e.preventDefault(); e.stopPropagation(); } }, true);
  return li;
}
function fillRow(li, x) {
  const id = x.id;
  const now = JSON.stringify([x, day, today(), money(), storesFor(x)[0]]);
  if (li.dataset.was === now) return; // only what changed is drawn again
  li.dataset.was = now;
  const q = (s) => li.querySelector(s), g = GROUPS[groupOf(x)];
  li.classList.toggle('done', !!x.done);
  li.style.setProperty('--c', g.color);
  q('.name').textContent = x.name;
  q('.qty').textContent = x.qty ? showQty(x.qty) : '';
  const when = [x.day && x.day !== day && DayText(x.day), x.time && clockText(x.time)].filter(Boolean).join(' ');
  const steps = x.steps?.length && x.steps.filter((s) => s.d).length + '/' + x.steps.length + ' steps';
  q('.info').textContent = (x.done ? [x.back && 'Back ' + dayText(x.back)] : onWay(x) ? ['📦 ' + orderText(x), x.price && cash(cost(x)), x.note] : [when, x.price && cash(cost(x)), steps, x.rep && repText(x.rep), x.low && 'No rush', x.note]).filter(Boolean).join(' · ');
  q('.info').hidden = !q('.info').textContent;
  q('.info').classList.toggle('late', !x.done && !!dayOf(x) && dayOf(x) < today());
  q('.tick').setAttribute('aria-label', (onWay(x) ? 'It’s here: ' : 'Bought ') + x.name);
  press(q('.tick'), x.done);
  q('.badge').textContent = emojiOf(x);
  q('.row').classList.toggle('hot', !!x.urgent && !x.done);
  // An own link opens the product. Otherwise a thing you buy online gets a search in the favorite store, with the order form ready for when you come back
  const link = !x.done && safeLink(x.link || ''), find = !link && !x.done && !onWay(x) && groupOf(x) === 'web' && storesFor(x)[0];
  q('.link').hidden = !link && !find;
  q('.link').onclick = find ? () => { openStore(find, x); setTimeout(() => { const y = get(id); if (y && topmost() === document.body) findSheet(y); }, 400); } : null;
  if (q('.link').dataset.find !== String(!!find)) { q('.link').dataset.find = !!find; q('.link').innerHTML = find ? ICON.find : ICON.link; }
  if (link || find) { q('.link').href = link || storeLink(find, x); if (!link && APPS[find.name]) q('.link').removeAttribute('target'); else q('.link').target = '_blank'; q('.link').setAttribute('aria-label', link ? 'Open the link for ' + x.name : 'Find ' + x.name + ' on ' + find.name); }
  const pic = q('.pic');
  pic.setAttribute('aria-label', 'See the photo of ' + x.name);
  if (pic.dataset.id === (x.photo || '')) return;
  pic.dataset.id = x.photo || '';
  pic.hidden = true; q('.badge').hidden = false;
  if (x.photo) photos.get(x.photo).then((url) => { if (url && pic.dataset.id === x.photo) { pic.firstChild.src = url; pic.hidden = false; q('.badge').hidden = true; } }).catch(() => {});
}
let showTimer;
function show(id, wait) { // bring a row into view and flash it; wait: after the friend has caught it
  clearTimeout(showTimer);
  if (wait) { showTimer = setTimeout(() => { if (topmost() === document.body) show(id); }, wait); return; }
  const li = rows.get(id);
  if (!li?.isConnected || view !== 'list') return;
  const at = li.getBoundingClientRect();
  if (at.top < 0 || at.bottom > innerHeight - 150) li.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  li.classList.remove('new'); void li.offsetWidth; li.classList.add('new');
}

/* ---------- The list page ---------- */
function render() {
  const mine = here(), live = mine.filter((x) => !x.done && !onWay(x)), way = mine.filter(onWay).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || b.at - a.at), done = mine.filter((x) => x.done);
  drawHero(mine, live, done, way);
  drawWeek();

  const present = Object.keys(GROUPS).filter((g) => live.some((x) => groupOf(x) === g));
  if (filter === 'done' ? !done.length : filter === 'way' ? !way.length : filter !== 'all' && !present.includes(filter)) filter = 'all';
  const shown = filter === 'all' ? live : live.filter((x) => groupOf(x) === filter); // none when only bought things show
  const urgent = shown.filter((x) => x.urgent).sort(byTime), others = shown.filter((x) => !x.urgent).sort(byTime);
  let parts = sorting() ? present.map((g) => [g, GROUPS[g].emoji + ' ' + GROUPS[g].name, others.filter((x) => groupOf(x) === g)]).filter(([, , l]) => l.length) : [];
  if (parts.length < 2) parts = others.length ? [['rest', urgent.length ? 'Can wait' : '', others]] : [];
  if (urgent.length) parts.unshift(['now', '🔥 Need now', urgent]);
  if (way.length && (filter === 'all' || filter === 'way')) parts.push(['way', '📦 On the way', way]);
  if (done.length && (filter === 'all' || filter === 'done')) parts.push(['done', 'Bought', done]);

  for (const [id, li] of rows) if (!all.has(id)) { li.remove(); rows.delete(id); }
  const shut = folded && filter !== 'done' && live.length > 0;
  const order = parts.flatMap(([g, title, l]) => {
    const fold = g === 'done' && h('button', { type: 'button', id: 'fold', ariaExpanded: String(!shut), onclick: () => { folded = !shut; store.set('fold', folded ? 'on' : 'off'); render(); $('fold')?.focus(); } }, 'Bought · ' + l.length + (shut ? '  ▸' : '  ▾'));
    const kids = g === 'done' && shut ? [] : l.map((x) => { if (!rows.has(x.id)) rows.set(x.id, makeRow(x.id)); fillRow(rows.get(x.id), x); return rows.get(x.id); });
    return [...(title ? [h('li', { class: 'head' }, fold || title)] : []), ...kids];
  });
  const ul = $('list'), focus = document.activeElement;
  for (const li of [...ul.children]) if (!order.includes(li)) li.remove();
  order.forEach((li, i) => { if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] || null); });
  if (focus !== document.activeElement && focus?.isConnected && ul.contains(focus)) focus.focus({ preventScroll: true });
  $('clear').hidden = !done.some((x) => !x.back) || shut;

  const chip = (v, text) => btn(text, () => { filter = v; render(); }, 'chip', { ariaPressed: String(filter === v) });
  $('filters').hidden = present.length + !!done.length + !!way.length < 2;
  $('filters').replaceChildren(chip('all', 'All ' + live.length), ...present.map((g) => chip(g, GROUPS[g].emoji + ' ' + GROUPS[g].name + ' ' + live.filter((x) => groupOf(x) === g).length)), ...(way.length ? [chip('way', '📦 On the way ' + way.length)] : []), ...(done.length ? [chip('done', '✅ Bought ' + done.length)] : []));

  $('empty').hidden = mine.length > 0;
  if (!mine.length) $('empty').replaceChildren(h('b', {}, day ? 'Nothing planned' : 'My basket is empty'), h('p', {}, day ? 'Anything you add now is planned for ' + dayText(day) + '.' : 'Next time something pops into your head, drop it in here.'));
  const late = overdue().length, trip = tripNow();
  $('late').hidden = !late;
  $('late').replaceChildren(h('span', {}, plural(late, 'thing') + ' left from earlier days'), h('b', {}, 'Review'));
  $('trip-on').hidden = !trip;
  $('trip-on').replaceChildren(h('span', {}, '🛒 You’re on a shopping trip'), h('b', {}, 'Open'));
  askOld(live);
  quick();
  chips();
  if (view !== 'list') PAGES[view]();
  const due = items().filter((x) => !x.wish && !x.done && !onWay(x) && x.day && x.day <= today()).length; // the number on the app's icon
  (due ? navigator.setAppBadge?.(due) : navigator.clearAppBadge?.())?.catch(() => {});
}
let petItems = []; // what sticks out of the basket: { id, e }
function drawPet() {
  const next = here().sort((a, b) => a.at - b.at).slice(-SLOTS.length).map((x) => ({ id: x.id, e: emojiOf(x) })), look = JSON.stringify([animal(), wear(), stageOf(levelOf(game.xp)), next]);
  if ($('pet').dataset.look === look) return;
  $('pet').dataset.look = look;
  petItems = next;
  $('pet').innerHTML = friend({ items: next.map((x) => x.e) });
  $('bar-pet').innerHTML = friend({ basket: false, view: '38 18 124 124' });
  $('bar-pet').nextSibling.textContent = ANIMALS[animal()].name;
}
function drawHero(mine, live, done, way) {
  const share = mine.length ? done.length / mine.length * 100 : 0, level = levelOf(game.xp), total = sum(live, cost);
  $('title').textContent = day ? DayText(day) : listName();
  $('title').setAttribute('aria-label', day ? DayText(day) + ', back to any day' : listName() + ', choose a list');
  $('sub').textContent = [live.length ? live.length + ' to get' : way.length ? '' : mine.length ? 'All bought!' : 'Nothing here yet', way.length && way.length + ' on the way', total && 'about ' + cash(total), day && lists.length > 1 && listName()].filter(Boolean).join(' · ');
  $('ring').style.strokeDasharray = share + ' 100';
  $('ring').style.opacity = share ? 1 : 0;
  drawPet();
  $('pet').style.setProperty('--grow', .8 + .02 * Math.min(level, 10));
  $('level').textContent = 'Lv ' + level + ' · ' + titleOf(level);
}
function drawWeek() {
  const keys = Array.from({ length: 7 }, (_, i) => addDays(week, i)), busy = new Set(items().filter((x) => !x.wish && !x.done && listOf(x) === current).map(dayOf));
  $('month').textContent = monthText(keys[3]);
  press($('any'), !day);
  if (document.activeElement !== $('jump')) $('jump').value = day || today();
  const active = document.activeElement?.dataset?.day;
  $('days').replaceChildren(...keys.map((k) => h('button', { type: 'button', class: 'day' + (k === today() ? ' now' : ''), 'data-day': k, ariaPressed: String(k === day), 'aria-label': dateText(k, { weekday: 'long', day: 'numeric', month: 'long' }) + (busy.has(k) ? ', has shopping' : ''), onclick: () => goDay(k === day ? '' : k) },
    dateText(k, { weekday: 'short' }).slice(0, 3), h('b', {}, String(fromKey(k).getDate())), busy.has(k) && h('i'))));
  if (active) $('days').querySelector('[data-day="' + active + '"]')?.focus({ preventScroll: true });
}
function goDay(k) { day = k; filter = 'all'; if (k) week = weekStart(k); render(); }
$('any').onclick = () => goDay('');
$('prev').onclick = () => { week = addDays(week, -7); render(); };
$('next').onclick = () => { week = addDays(week, 7); render(); };
$('jump').onchange = () => { if (isDay($('jump').value)) goDay($('jump').value); };
$('title').onclick = () => day ? goDay('') : listsSheet();
$('clear').onclick = () => {
  const done = here().filter((x) => x.done && !x.back);
  toast('Cleared ' + plural(done.length, 'item'), change(done.map((x) => [x.id, null])));
  say('All cleared. Light as a feather!');
};

// Something that has waited three weeks gets one question a day at most
let asking = null;
function askOld(live) {
  asking = store.get('asked') !== new Date().toDateString() && live.filter((x) => !x.day && !x.low && Date.now() - Math.max(x.at, x.asked || 0) > 21 * DAY).sort((a, b) => a.at - b.at)[0] || null;
  $('ask').hidden = !asking;
  if (asking) $('ask-text').textContent = '“' + asking.name + '” has been in my basket for ' + Math.floor((Date.now() - asking.at) / (7 * DAY)) + ' weeks. Still want it?';
}
const answer = (fn) => () => { const x = asking; if (x) { store.set('asked', new Date().toDateString()); fn(x); } };
$('ask-keep').onclick = answer((x) => { patch(x, { asked: Date.now() }); say('Okay, I’ll keep it safe.'); });
$('ask-got').onclick = answer((x) => setDone(x, true));
$('ask-drop').onclick = answer(discard);

/* ---------- Adding ---------- */
const PLAIN = { cat: '', prio: '', rep: '', day: '', time: '' };
let more = { ...PLAIN }; // picked with the chips under the add box
const fields = [$('new'), $('new2')]; // the add box, and the small one that follows when you scroll
function typed(text) {
  for (const f of fields) if (f.value !== text) f.value = text;
  store.set('draft', text);
  mouth(); quick(); chips(); peek();
}
// What is being typed, as a picture beside the microphone: your own photo when it has one, else an emoji
let peeked = '';
function peek() {
  const text = $('new').value, last = /[,،;]\s*$/.test(text) ? '' : split(text).at(-1), name = last ? parse(last).name : '', key = keyOf(name);
  const photo = key && (past.get(key)?.photo || here().find((x) => x.photo && keyOf(x.name) === key)?.photo), show = name && emojiOf({ name, cat: more.cat || past.get(key)?.cat });
  const now = peeked = photo || show || '';
  const put = (kid) => { for (const p of document.querySelectorAll('.peek')) { p.hidden = !kid; if (p.dataset.now !== now) { p.dataset.now = now; p.replaceChildren(...(kid ? [kid.cloneNode(true)] : [])); } } };
  if (!photo) { put(show ? h('i', {}, show) : null); return; }
  photos.get(photo).catch(() => '').then((url) => { if (peeked === now) put(url ? h('img', { src: url, alt: '' }) : show ? h('i', {}, show) : null); });
}
for (const f of fields) {
  f.oninput = () => typed(f.value);
  f.onpaste = (e) => { // a pasted list keeps its lines apart
    const text = e.clipboardData?.getData('text') || '';
    if (!/\S[^\S\n]*\n\s*\S/.test(text)) return;
    e.preventDefault();
    f.setRangeText(text.trim().replace(/\s*\n\s*/g, ', '), f.selectionStart, f.selectionEnd, 'end');
    f.oninput();
  };
}
const picked = () => {
  const x = {}, on = more.day || day || (more.time && today());
  if (more.cat) x.cat = more.cat;
  if (more.prio) x[more.prio] = true;
  if (more.rep) x.rep = more.rep;
  if (on) x.day = on;
  if (more.time) x.time = more.time;
  return x;
};
const findTold = ({ name }) => { const key = keyOf(name); return here().find((y) => !y.done && (forms(key).includes(keyOf(y.name)) || forms(keyOf(y.name)).includes(key))); };
$('feed').onsubmit = $('sticky').onsubmit = (e) => {
  e.preventDefault();
  const list = split($('new').value);
  if (!list.length) { say('That was just air. Type something!'); e.target.querySelector('input').focus(); return; }
  const told = list.length === 1 && command(list[0]);
  if (told?.act === 'ordered') { typed(''); orderTold(told); return; }
  if (told) { // "I bought the milk" ticks it off, when milk is there
    const x = findTold(told);
    if (x) { typed(''); told.act === 'bought' ? setDone(x, true) : discard(x); return; }
  }
  const wishes = [], others = [];
  for (const s of list) { const w = parseWish(s); w ? wishes.push(w) : others.push({ ...picked(), ...parse(s) }); }
  typed('');
  if (wishes.length) addWishes(wishes);
  if (others.length) feed(others);
};
function feed(list) {
  stopEars();
  const near = items().filter((x) => !x.wish && listOf(x) === current), changes = new Map(), added = [], known = [];
  for (const x of list) {
    const { name: said, ...details } = x, key = keyOf(said), old = past.get(key) || {}, name = said === key && old.name || said, twin = near.find((y) => keyOf(y.name) === key);
    if (twin && !twin.done) { // already there: only what was said about it changes
      known.push(twin);
      if (onWay(twin)) continue; // never ordered twice by accident
      if (Object.keys(details).length) { Object.assign(twin, details); changes.set(twin.id, data(twin)); }
      continue;
    }
    const y = { ...details, id: twin ? twin.id : newId(), name, at: Date.now() - added.length, list: listField(current), rep: x.rep || twin?.rep, steps: twin?.steps?.map((s) => ({ ...s, d: false })) };
    for (const k of ['cat', 'price', 'note', 'link', 'photo']) y[k] = x[k] || old[k] || twin?.[k];
    remember(name, {}, 1);
    if (twin) near.splice(near.indexOf(twin), 1);
    near.push(y); added.push(y); changes.set(y.id, data(y));
  }
  const first = added[0] || known[0];
  more = { ...PLAIN };
  filter = 'all';
  if (day && first.day !== day) day = ''; // it went to another day, so show where it is
  if (changes.size) change([...changes]); else render();
  go('list');
  show(first.id, !calm.matches && added.length && seen($('stage').getBoundingClientRect()) ? 1000 : 0);
  if (!added.length && onWay(first)) say('Already ordered! ' + orderText(first) + '.');
  else if (!added.length) say(changes.size ? 'Already in my basket. Updated!' : known.length > 1 ? 'All of that is already in my basket!' : 'Already in my basket!');
  else if (added.length > 1) toss(added, added.length + ' things at once. Strong arms!' + (known.length ? ' The rest I had.' : ''));
  else toss([first], first.day ? 'Got it! For ' + dayText(first.day) + (first.time ? ' at ' + clockText(first.time) : '') + '.' : first.rep ? 'Got it! ' + repText(first.rep) + '.' : '');
}
// Favorites and things added twice; while typing, anything added before that matches the last item typed
function quick() {
  const text = $('new').value, parts = split(text), open = !/[,،;]\s*$/.test(text);
  const last = open && parts.length ? parse(parts.at(-1)) : null, word = last ? keyOf(last.name) : '';
  const have = new Set(items().filter((x) => !x.wish && !x.done && listOf(x) === current).map((x) => keyOf(x.name)));
  const list = [...past].filter(([k, p]) => !have.has(k) && (word ? k.includes(word) && k !== word : p.fav ?? p.n > 1))
    .sort(([a, x], [b, y]) => (word ? b.startsWith(word) - a.startsWith(word) : 0) || !!y.fav - !!x.fav || y.n - x.n).slice(0, 12);
  $('quick').hidden = !list.length;
  $('quick').replaceChildren(...list.map(([, p]) => btn(h('span', { dir: 'auto' }, p.name), () => {
    const others = (last ? parts.slice(0, -1) : parts).map((s) => ({ ...picked(), ...parse(s) }));
    const it = { ...picked(), ...last, name: p.name };
    typed('');
    feed([...others, it]);
  }, 'chip', { 'aria-label': 'Add ' + p.name })));
}
// Day, time, urgency, repeat and group: shown while the add box is in use
let using = false;
function chips() {
  $('extras').hidden = !using && !$('new').value.trim() && !Object.values(more).some(Boolean);
  if ($('extras').hidden || document.activeElement?.closest('#extras input')) return; // never pull a picker from under the finger
  const now = today(), active = document.activeElement?.dataset?.k;
  const days = [['Today', now], ['Tomorrow', addDays(now, 1)], ['Weekend', weekendDay()]].filter(([, k], i, l) => l.findIndex(([, j]) => j === k) === i), known = days.some(([, k]) => k === more.day);
  const over = (type, key, ok, label) => h('input', { type, value: more[key], class: 'over', 'aria-label': label, onchange: (e) => { more[key] = ok(e.target.value) ? e.target.value : ''; e.target.blur(); chips(); } });
  const next = (key, values) => () => { more[key] = values[(values.indexOf(more[key]) + 1) % values.length]; chips(); };
  $('c-day').replaceChildren(
    ...days.map(([t, k]) => btn(t, () => { more.day = more.day === k ? '' : k; chips(); }, 'chip', { ariaPressed: String(more.day === k), 'data-k': t })),
    h('label', { class: 'chip' + (more.day && !known ? ' on' : '') }, '📅 ' + (more.day && !known ? DayText(more.day) : 'Date'), over('date', 'day', isDay, 'Pick a date')),
    h('label', { class: 'chip' + (more.time ? ' on' : '') }, '🕒 ' + (more.time ? clockText(more.time) : 'Time'), over('time', 'time', isTime, 'Pick a time')));
  $('c-opt').replaceChildren(
    btn({ '': '⭐ Normal', urgent: '🔥 Need it now', low: '🌿 No rush' }[more.prio], next('prio', ['', 'urgent', 'low']), 'chip' + (more.prio ? ' on' : ''), { 'data-k': 'prio' }),
    btn('🔁 ' + (more.rep ? repText(more.rep) : 'Repeat'), next('rep', REPEATS.map(([v]) => v)), 'chip' + (more.rep ? ' on' : ''), { 'data-k': 'rep' }),
    btn(more.cat ? GROUPS[more.cat].emoji + ' ' + GROUPS[more.cat].name : '✨ Auto group', next('cat', ['', ...Object.keys(GROUPS)]), 'chip' + (more.cat ? ' on' : ''), { 'data-k': 'cat' }));
  if (active) $('extras').querySelector('[data-k="' + active + '"]')?.focus();
}
$('feed').addEventListener('focusin', () => { if (!using) { using = true; chips(); } });
$('extras').onmousedown = (e) => { if (e.target.closest('button')) e.preventDefault(); }; // the keyboard stays up while picking
$('feed').addEventListener('focusout', () => setTimeout(() => { if (!$('feed').contains(document.activeElement)) { using = false; chips(); } }, 250));
new IntersectionObserver(([e]) => {
  const on = !e.isIntersecting && view === 'list' && e.boundingClientRect.top < 0;
  $('sticky').classList.toggle('show', on);
  $('sticky').inert = !on;
}).observe($('feed'));

// Voice: what is heard shows in the box, and is shown to confirm when you stop talking
const Ears = window.SpeechRecognition || window.webkitSpeechRecognition;
const SPOKEN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const spoken = (s) => s.replace(/[.؟?]+$/, '').replace(/\s+(?:and then|and also|and|then|comma)\s+/gi, ', ').replace(/(^|, )(\w+)(?= \S)/g, (m, a, w) => SPOKEN[w.toLowerCase()] ? a + SPOKEN[w.toLowerCase()] : m);
const mics = document.querySelectorAll('.mic');
let ears = null;
function stopEars() { if (ears) { const e = ears; ears = null; e.abort(); mics.forEach((m) => press(m, false)); } }
for (const mic of mics) {
  mic.innerHTML = ICON.mic;
  mic.hidden = !Ears;
  mic.onclick = () => {
    if (ears) { ears.stop(); return; }
    if (smartOn() && !store.get('smartnote')) { smartNote(mic.onclick); return; }
    const before = $('new').value.trim().replace(/[,،]$/, ''), me = ears = new Ears();
    let heard = '', trouble = '', quiet;
    const stopIn = (ms) => { clearTimeout(quiet); quiet = setTimeout(() => { if (ears === me) me.stop(); }, ms); }; // iPhone keeps listening otherwise
    me.lang = store.get('tongue') || navigator.language || 'en-US';
    me.interimResults = true;
    me.onresult = (e) => { stopIn(2000); heard = [...e.results].map((x) => x[0].transcript).join(' '); typed([before, spoken(tidy(heard))].filter(Boolean).join(', ').slice(0, 2000)); };
    me.onerror = (e) => { trouble = e.error; };
    me.onend = async () => {
      clearTimeout(quiet);
      if (ears !== me) return;
      ears = null;
      mics.forEach((m) => press(m, false));
      if (heard) {
        const box = $('new').value;
        say('Let me think…');
        const parts = split(spoken(tidy(heard))), told = parts.length === 1 && command(parts[0]);
        if (told?.act === 'ordered') { typed(before); rest(); orderTold(told); return; }
        let list = await askSmart(tidy(heard));
        if (ears || $('new').value !== box || topmost() !== document.body) return; // added, changed or spoken again in the meantime
        if (!list?.length) list = readPlain(tidy(heard));
        typed(before);
        rest();
        if (list.length) smartSheet(list);
      }
      else if (/not-allowed|service|language|network/.test(trouble)) { say('I can’t listen here. Try the microphone on your keyboard.'); mic.parentNode.querySelector('input').focus(); }
      else say('I didn’t catch that. Try again?');
    };
    try { me.start(); mics.forEach((m) => press(m, true)); say('I’m listening…'); stopIn(8000); } catch { trouble = 'service'; me.onend(); }
  };
}

/* ---------- Plan, Wishes and your animal ---------- */
const mini = (x, right, onclick) => opt(emojiOf(x), (x.urgent ? '🔥 ' : '') + x.name + (x.qty ? ' ' + showQty(x.qty) : ''), right, onclick || (() => { const now = get(x.id); if (now) editSheet(now); }));
const opts = (...kids) => h('div', { class: 'opts' }, kids);
const big = (n, text, lines = [], more) => h('div', { class: 'big' }, more, h('b', {}, String(n)), text, h('ul', {}, lines.filter(Boolean).map((t) => h('li', { dir: 'auto' }, t))));
const moveTo = (list, k, text) => toast(text, change(list.map((x) => [x.id, data({ ...x, day: k })])));
const PAGES = {
  plan() {
    const now = today(), late = overdue(), open = items().filter((x) => !x.wish && !x.done && !onWay(x) && x.day >= now).sort(byTime), way = items().filter((x) => !x.wish && onWay(x)), odd = way.filter((x) => !x.due || x.due < now), days = new Map();
    const put = (k, el) => days.set(k, [...(days.get(k) || []), el]);
    for (const x of open) put(x.day, mini(x, [x.time && clockText(x.time), x.rep && repText(x.rep)].filter(Boolean).join(' · ')));
    for (const x of way) if (x.due >= now) put(x.due, mini(x, '📦 ' + (x.shop || 'Arrives')));
    for (const x of items()) if (x.done && x.back) put(x.back, mini(x, '🔁 Comes back'));
    const due = open.filter((x) => x.day === now);
    $('v-plan').replaceChildren(...real([h('h2', {}, 'Plan'), h('p', { class: 'muted' }, 'What to buy when, and what comes back by itself.'),
      late.length > 0 && [h('h3', {}, 'From earlier days'), opts(late.map((x) => mini(x, DayText(x.day)))), btn('Bring them all to today', () => bring(late), 'btn solo')],
      [...days].sort(([a], [b]) => a.localeCompare(b)).map(([k, l]) => [h('h3', {}, btn(DayText(k) + '  ›', () => { go('list'); goDay(k); }, '')), opts(l)]),
      odd.length > 0 && [h('h3', {}, '📦 Orders on the way'), opts(odd.map((x) => mini(x, orderText(x))))],
      due.length > 0 && btn('Move today’s things to tomorrow', () => moveTo(due, addDays(now, 1), 'Moved ' + plural(due.length, 'thing') + ' to tomorrow'), 'btn solo'),
      !days.size && !late.length && !odd.length && h('div', { style: 'margin-top:16px' }, big('🗓️', 'Nothing planned yet. Try “eggs tomorrow” or “coffee every 2 weeks”.'))]));
  },
  wish() {
    const list = items().filter((x) => x.wish && !x.done).sort((a, b) => (a.by || '9').localeCompare(b.by || '9') || b.at - a.at), granted = bought.filter((b) => b.wish).reverse(), total = sum(list, cost);
    const on = document.activeElement?.id;
    const input = h('input', { id: 'w-new', 'aria-label': 'New wish', placeholder: 'One day I’d love…', dir: 'auto', maxLength: 200, autocomplete: 'off', value: $('w-new')?.value || '' }), by = monthSelect('w-by', $('w-by')?.value);
    const add = (e) => {
      e.preventDefault();
      const w = tidy(input.value) && parseWish('wish ' + tidy(input.value));
      if (!w) return;
      w.by ||= by.value;
      input.value = by.value = '';
      addWishes([w]);
      $('w-new').focus();
    };
    const row = (x) => h('div', { class: 'opt', style: 'padding:0 10px 0 0' }, mini(x, cost(x) ? cash(cost(x)) : ''), btn('Buy it', () => wishSheet(x), 'btn', { 'aria-label': 'Buy ' + x.name }));
    $('v-wish').replaceChildren(...real([h('h2', {}, 'Wishes'), h('p', { class: 'muted' }, 'Things for one day. They stay off your shopping list until you’re ready.'),
      h('form', { class: 'add card', style: 'margin:14px 0 10px', onsubmit: add }, h('div', { class: 'line' }, input, h('button', { class: 'plus', 'aria-label': 'Add wish' }, '+')), h('div', { style: 'padding:4px 12px' }, by)),
      total > 0 && h('p', { class: 'muted' }, 'All together: about ' + cash(total)),
      [...new Set(list.map((x) => x.by || ''))].map((m) => [h('h3', {}, m ? 'Maybe by ' + monthText(m) : 'Some day'), opts(list.filter((x) => (x.by || '') === m).map(row))]),
      !list.length && h('div', { style: 'margin-top:12px' }, big('💫', 'No wishes yet. In the list you can also type “someday a record player by June”.')),
      granted.length > 0 && [h('h3', {}, 'Wishes granted'), opts(granted.slice(0, 50).map((b) => h('div', { class: 'opt' }, h('i', { 'aria-hidden': 'true' }, '✨'), h('b', { dir: 'auto' }, b.name), h('small', {}, DayText(boughtDay(b))))))]]));
    if (on === 'w-new' || on === 'w-by') $(on).focus();
  },
  me() {
    const L = levelOf(game.xp), from = xpFor(L), next = xpFor(L + 1), look = wear();
    const outfit = (w) => h('button', { type: 'button', disabled: w.level > L, ariaPressed: String(look === w.id), onclick: () => { store.set('wear', w.id); render(); act($('me-pal'), 'wear', 950); } }, h('i', { 'aria-hidden': 'true' }, w.level > L ? '🔒' : w.emoji), w.name, w.level > L && h('small', {}, h('br'), 'Level ' + w.level));
    const badge = (b) => h('li', { class: game.badges[b.id] ? '' : 'no' }, h('i', { 'aria-hidden': 'true' }, b.emoji), h('span', {}, b.name, h('small', {}, game.badges[b.id] ? 'Earned ' + dateText(game.badges[b.id], { day: 'numeric', month: 'short' }) : b.how)));
    $('v-me').replaceChildren(h('h2', {}, 'Your ' + friendName()),
      h('div', { class: 'me' }, h('button', { type: 'button', id: 'me-pal', 'aria-label': 'Tickle your ' + friendName(), svg: friend({ items: petItems.map((x) => x.e) }), onclick: () => act($('me-pal'), 'giggle', 720) }), h('div', { style: 'flex:1' }, h('b', {}, 'Level ' + L + ' ' + titleOf(L)), h('div', { class: 'xp' }, h('i', { style: 'width:' + (game.xp - from) / (next - from) * 100 + '%' })), h('p', {}, next - game.xp + ' XP to level ' + (L + 1)))),
      h('p', { class: 'muted' }, 'Buying something earns 10 XP, 15 if you needed it now, 5 if there was no rush. Emptying a list adds 25.'),
      h('h3', {}, 'Your animal'), animals(() => { render(); act($('me-pal'), 'hello', 1650); }),
      h('p', { class: 'muted' }, 'It hatches at level 3, is all grown up at level 6 and turns into a superhero at level 10.'),
      h('h3', {}, 'Outfits'), h('div', { class: 'themes' }, WEAR.map(outfit)),
      h('h3', {}, 'Your shopping'), opts(opt('📊', 'Weekly recap', '', () => weekSheet()), opt('🖼️', 'Monthly recap', 'As a picture', () => monthSheet()), opt('🧾', 'Bought history', plural(bought.length, 'thing'), historySheet)),
      h('h3', {}, 'Badges · ' + Object.keys(game.badges).length + ' of ' + BADGES.length), h('ul', { class: 'badges' }, BADGES.map(badge)));
  }
};
// The eight animals to choose from
const animals = (done) => h('div', { class: 'animals', role: 'group', 'aria-label': 'Your animal' }, Object.entries(ANIMALS).map(([k, a]) => h('button', { type: 'button', 'data-animal': k, ariaPressed: String(k === animal()), svg: pal({ kind: k, level: 4, basket: false }) + a.name, onclick: () => { store.set('animal', k); done(); } })));
function go(v) {
  if (v !== view) scrollTo(0, 0);
  view = v;
  for (const p of ['list', ...Object.keys(PAGES)]) $('v-' + p).hidden = p !== v;
  for (const b of $('bar').querySelectorAll('[data-v]')) b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (v !== 'list') { $('sticky').classList.remove('show'); $('sticky').inert = true; }
  render();
}
for (const b of $('bar').querySelectorAll('[data-v]')) b.onclick = () => {
  if (b.dataset.v === 'list' && view === 'list') { goDay(''); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); } else go(b.dataset.v);
};
$('stage').onclick = () => go('me');
