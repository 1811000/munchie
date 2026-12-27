// Everything that slides up: editing, wishes, shopping trips, recaps, the menu, export and import.
const muted = (text, style = 'margin-bottom:10px') => h('p', { class: 'muted', style }, text);
const h3 = (text) => h('h3', {}, text);
const errLine = (text = '') => h('p', { class: 'err', role: 'status' }, text);
const backDone = () => [btn('Back', menuSheet), btn('Done', closeSheet, 'btn go')];
const photoSheet = (x, src) => sheet(x.name, h('img', { class: 'photo', style: 'max-height:65dvh', alt: 'Photo of ' + x.name, src }));
function download(file) {
  const a = h('a', { href: URL.createObjectURL(file), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/* ---------- Editing ---------- */
const isFav = (name) => { const p = past.get(keyOf(name)); return !!(p && (p.fav ?? p.n > 1)); };
function editSheet(x) {
  const f = { ...x, group: groupOf(x), fav: isFav(x.name), steps: (x.steps || []).map((s) => ({ ...s })) };
  let picture = null;
  const err = errLine();
  const field = (id, label, props, tag = 'input') => { const el = h(tag, { id, class: 'field', ...props }); if (tag !== 'select') { el.dir = 'auto'; el.autocomplete = 'off'; } return [el, h('label', { class: 'f', htmlFor: id }, label, el)]; };
  const [name, nameBox] = field('e-name', 'Item', { value: x.name, maxLength: 80 });
  const [qty, qtyBox] = field('e-qty', 'Quantity', { value: x.qty || '', maxLength: 20, placeholder: '1' });
  const [price, priceBox] = field('e-price', 'Price each', { value: x.price || '', inputMode: 'decimal', maxLength: 12 });
  const [group, groupBox] = field('e-group', 'Group', {}, 'select');
  group.append(...Object.entries(GROUPS).map(([v, g]) => new Option(g.emoji + ' ' + g.name, v)));
  group.value = f.group;
  const [list, listBox] = field('e-list', 'List', {}, 'select');
  list.append(...lists.map((l) => new Option(l.name, l.id)));
  list.value = listOf(x);

  // When
  const dayBox = h('div'), dateIn = h('input', { id: 'e-day', type: 'date', class: 'field', 'aria-label': 'Day', onchange: () => { f.day = isDay(dateIn.value) ? dateIn.value : ''; days(); } });
  const timeIn = h('input', { id: 'e-time', type: 'time', class: 'field', 'aria-label': 'Time', onchange: () => { f.time = isTime(timeIn.value) ? timeIn.value : ''; if (f.time && !f.day) f.day = today(); days(); } });
  const alertBtn = btn('📅 Add an alert to iPhone Calendar', () => calendar({ ...f, name: tidy(name.value) || x.name }), 'btn solo');
  function days() {
    if (!f.day) f.time = '';
    dateIn.value = f.day || ''; timeIn.value = f.time || '';
    dayBox.replaceChildren(seg([['', 'Any day'], [today(), 'Today'], [addDays(today(), 1), 'Tomorrow']], f.day || '', (v) => { f.day = v; days(); }));
    alertBtn.hidden = !f.day;
  }
  days();

  // More options
  const stepBox = h('div'), stepIn = h('input', { id: 'e-step', class: 'field', dir: 'auto', maxLength: 300, autocomplete: 'off', placeholder: 'Taco night: beef, salsa…', 'aria-label': 'New checklist line', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } } });
  const addStep = () => { for (const t of split(stepIn.value)) if (f.steps.length < 30) f.steps.push({ t: t.slice(0, 80), d: false }); stepIn.value = ''; drawSteps(); };
  const drawSteps = () => stepBox.replaceChildren(...f.steps.map((s, i) => h('div', { class: 'step' + (s.d ? ' on' : '') },
    btn(h('i', { 'aria-hidden': 'true' }, '✓'), () => { s.d = !s.d; drawSteps(); }, 'tick', { ariaPressed: String(s.d), 'aria-label': 'Got ' + s.t }), h('span', { dir: 'auto' }, s.t), btn('✕', () => { f.steps.splice(i, 1); drawSteps(); }, 'round', { 'aria-label': 'Remove ' + s.t }))));
  drawSteps();
  const [note, noteBox] = field('e-note', 'Note', { value: x.note || '', maxLength: 500, placeholder: 'Size, brand, color…' }, 'textarea');
  const [link, linkBox] = field('e-link', 'Link', { value: x.link || '', inputMode: 'url', maxLength: 2000, placeholder: 'Product page', autocapitalize: 'off' });
  const photoBox = h('div');
  const photo = (url) => photoBox.replaceChildren(...real([url && h('img', { class: 'photo', src: url, alt: 'Photo of the item' }), h('div', { class: 'seg' }, btn(url ? 'Change photo' : '📷 Add a photo', () => $('snap').click(), ''), btn('🖼️ Find a photo', () => finder.open(), ''), url && btn('Remove photo', () => { f.photo = picture = null; photo(); }, ''))]));
  const finder = photoFinder(() => name.value, (url) => { f.photo = newId(); picture = url; photo(url); });
  photo();
  if (x.photo) photos.get(x.photo).then((url) => { if (f.photo === x.photo && url) photo(url); }).catch(() => {});
  $('snap').onchange = async () => {
    const file = $('snap').files[0];
    $('snap').value = '';
    if (!file) return;
    err.textContent = 'Getting the photo ready…';
    try { const url = await shrink(file); f.photo = newId(); picture = url; photo(url); err.textContent = ''; } catch { err.textContent = 'I couldn’t open that photo. Try another one.'; }
  };
  const toggle = (key, text) => btn(text, (e) => { f[key] = !f[key]; press(e.currentTarget, f[key]); }, '', { ariaPressed: String(!!f[key]) });
  const by = monthSelect('e-by', x.by);
  const extra = h('div', { hidden: !(x.note || x.link || x.photo || x.steps?.length || x.nag) }, h3('Checklist'), stepBox, h('div', { class: 'with' }, stepIn, btn('Add', addStep)), noteBox, linkBox, h3('Photo'), photoBox, finder.box,
    h3('Extras'), h('div', { class: 'seg' }, toggle('fav', '⭐ Favorite'), !x.wish && toggle('nag', '🔔 Keep reminding')), !x.wish && muted('Keep reminding rings every 5 minutes after the set time, while ' + APP + ' is open.', 'margin-top:8px'),
    btn('📈 Buying pattern', () => patternSheet(x), 'btn solo'), !x.wish && btn('💫 Move to wishes', () => save({ wish: true, day: '', time: '', rep: '', nag: false, urgent: false, low: false, done: false, back: undefined }), 'btn solo'));
  const moreBtn = btn('More options', () => { extra.hidden = false; moreBtn.hidden = true; }, 'btn solo', { hidden: !extra.hidden });

  async function save(over = {}) {
    const now = get(x.id), n = tidy(name.value), typedLink = link.value.trim(), url = safeLink(typedLink), p = price.value.trim(), q = tidy(qty.value).slice(0, 20);
    const stop = (text, el) => { err.textContent = text; el.focus(); };
    if (!now) { closeSheet(); return; }
    if (!n) return stop('It needs a name.', name);
    if (p && !toPrice(p)) return stop('The price needs to be a number.', price);
    if (typedLink && !url) { extra.hidden = false; moreBtn.hidden = true; return stop('That link doesn’t look right. Check it or clear it.', link); }
    if (stepIn.value.trim()) addStep();
    if (picture) { try { await photos.put(f.photo, picture); } catch { err.textContent = 'I couldn’t save the photo. There may not be enough space.'; return; } }
    const y = { ...now, name: n, qty: q === '1' ? '' : q, price: toPrice(p), note: note.value.trim(), link: url, photo: f.photo, urgent: f.urgent, low: f.low, day: f.day, time: f.time, rep: f.rep, nag: f.nag, steps: f.steps,
      cat: group.value !== f.group ? group.value : now.cat, list: listField(list.value), by: x.wish ? by.value : undefined, ...over };
    if ((y.day || '') !== (now.day || '') || (y.rep || '') !== (now.rep || '')) y.date = undefined;
    if (y.done && y.rep !== now.rep) y.back = y.rep ? nextTime(y.rep, y.day || today()) : undefined;
    remember(n, { cat: y.cat, price: y.price, note: y.note, link: y.link, photo: y.photo, ...(f.fav !== isFav(n) && { fav: f.fav }) });
    closeSheet();
    if (JSON.stringify(data(y)) === JSON.stringify(data(now))) return;
    const undoIt = change([[x.id, data(y)]]);
    show(x.id);
    if (over.wish) say('I’ll keep dreaming about it.');
    toast(over.wish ? 'Moved to wishes' : 'Saved ' + n, undoIt);
  }
  const needs = [h3('How much you need it'), seg([['low', '🌿 No rush'], ['', '⭐ Normal'], ['now', '🔥 Need it now']], f.urgent ? 'now' : f.low ? 'low' : '', (v) => { f.urgent = v === 'now'; f.low = v === 'low'; }),
    h3('When'), dayBox, h('div', { class: 'two', style: 'margin-top:8px' }, dateIn, timeIn), alertBtn,
    h3('Buy it again'), seg(REPEATS.some(([v]) => v === (x.rep || '')) ? REPEATS : [...REPEATS, [x.rep, repText(x.rep)]], x.rep || '', (v) => { f.rep = v; })];
  // Saves first, so nothing typed is lost; true when the sheet could be closed
  const first = async () => { await save(); return !err.textContent && !!get(x.id); };
  const find = !onWay(x) && !x.done && btn('🔎 Find it online', async () => { if (await first()) findSheet(get(x.id)); }, 'btn solo');
  const findPic = !x.photo && btn('🖼️ Find a photo', () => { extra.hidden = false; moreBtn.hidden = true; finder.open(); }, 'btn solo');
  sheet(x.wish ? 'Edit wish' : 'Edit item', [onWay(x) && orderCard(x, first), nameBox, h('div', { class: 'two' }, qtyBox, priceBox), find, findPic, x.wish ? h('label', { class: 'f' }, 'When', by) : needs,
    !x.wish && lists.length > 1 ? h('div', { class: 'two' }, groupBox, listBox) : groupBox, moreBtn, extra, err],
  [btn('🗑️', () => { const now = get(x.id); closeSheet(); if (now) discard(now); }, 'btn bin', { 'aria-label': 'Delete' }), btn('Cancel', closeSheet), btn('Save', () => save(), 'btn go')]);
  leave = () => save(); // nothing typed is lost by tapping outside; Cancel is there to drop it
}
function patternSheet(x) {
  const mine = bought.filter((b) => keyOf(b.name) === keyOf(x.name)), days = [...new Set(mine.map(boughtDay))].sort(), now = today(), from = addDays(weekStart(now), -49);
  const gap = days.length > 1 ? Math.max(1, Math.round(daysBetween(days[0], days.at(-1)) / (days.length - 1))) : 0, spent = sum(mine, (b) => b.cost), rep = 'd' + gap;
  const cell = (k) => h('i', { class: (days.includes(k) ? 'on ' : '') + (k === now ? 'now ' : '') + (k > now ? 'off' : ''), title: dateText(k) });
  sheet('Buying pattern', [muted(x.name + ', the last 8 weeks'),
    h('div', { class: 'cal' }, Array.from({ length: 7 }, (_, i) => h('span', {}, dateText(addDays(from, i), { weekday: 'narrow' }))), Array.from({ length: 56 }, (_, i) => cell(addDays(from, i)))),
    big(mine.length, mine.length === 1 ? 'time bought' : 'times bought', [gap && 'About every ' + plural(gap, 'day'), days.length ? 'Last time: ' + dayText(days.at(-1)) : 'Buy it a few times and the pattern shows here', spent && 'Spent: ' + cash(spent)]),
    isRep(rep) && !x.wish && x.rep !== rep && btn('🔁 Bring it back every ' + plural(gap, 'day'), () => { closeSheet(); patch(get(x.id), { rep }); toast('Comes back every ' + plural(gap, 'day')); }, 'btn solo')]);
}
// A web app can't ring while it's closed, but the iPhone's own Calendar can
function calendar(x) {
  const esc = (s) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), what = 'Buy ' + x.name + (x.qty ? ' ' + showQty(x.qty) : '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Munchie//EN', 'BEGIN:VEVENT', 'UID:' + newId() + '@munchie', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART:' + x.day.replace(/-/g, '') + 'T' + (x.time || '10:00').replace(':', '') + '00', 'DURATION:PT15M', ...(x.rep ? ['RRULE:FREQ=' + (x.rep[0] === 'd' ? 'DAILY' : 'MONTHLY') + ';INTERVAL=' + x.rep.slice(1)] : []),
    'SUMMARY:🛒 ' + esc(what), ...(x.note ? ['DESCRIPTION:' + esc(x.note)] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(what), 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) h('a', { href: 'cal.html#' + encodeURIComponent(ics), target: '_blank', rel: 'noopener' }).click(); // the Home Screen app can't open the file itself
  else { download(new File([ics], 'munchie.ics', { type: 'text/calendar' })); toast('Calendar file ready'); }
}

/* ---------- Leftovers and wishes ---------- */
function bring(list) { if ($('sheet').open) closeSheet(); moveTo(list, today(), 'Moved to today'); }
$('late').onclick = () => {
  const late = overdue();
  sheet('From earlier days', [muted('Tap one to bring just that one to today.'), opts(late.map((x) => mini(x, DayText(x.day), () => bring([x]))))],
    [btn('Any day is fine', () => { closeSheet(); toast('They can wait', change(late.map((x) => [x.id, data({ ...x, day: '', time: '' })]))); }), btn('All to today', () => bring(late), 'btn go')]);
};
function monthSelect(id, value = '') {
  const s = h('select', { id, class: 'field', 'aria-label': 'Maybe by' }, new Option('No date, some day', '')), first = today().slice(0, 7) + '-01', months = Array.from({ length: 36 }, (_, i) => addMonths(first, i).slice(0, 7));
  if (value && !months.includes(value)) months.unshift(value);
  s.append(...months.map((m) => new Option('Maybe by ' + monthText(m), m)));
  s.value = value;
  return s;
}
function addWishes(list) {
  toast(list.length > 1 ? 'Saved ' + list.length + ' wishes' : 'Saved to wishes: ' + list[0].name, change(list.map((w, i) => [newId() + i, data({ ...w, wish: true, urgent: undefined, at: Date.now() - i })])));
  say('Ooh. I’ll dream about that.');
}
function wishSheet(x) {
  sheet(x.name, opts(
    opt('📝', 'Put it on my list', listName(), () => { closeSheet(); toast('It’s on your list now', patch(x, { wish: undefined, by: undefined, at: Date.now(), list: listField(current) })); }),
    opt('🎉', 'I already got it!', '', () => { closeSheet(); setDone(get(x.id), true); }),
    opt('🔎', 'Find it online', '', () => findSheet(x)),
    opt('✏️', 'Edit', '', () => editSheet(x))), btn('Cancel', closeSheet));
}

/* ---------- Shopping trip ---------- */
const tripNow = () => store.json('trip', (t) => isObj(t) && t.start > 0 && Array.isArray(t.ids), null);
let settle, wakeLock;
$('shop').onclick = $('trip-on').onclick = () => tripNow() ? tripSheet() : tripStart();
function tripStart() {
  const live = here().filter((x) => !x.done && !onWay(x));
  if (!live.length) { sheet('Going shopping?', muted('There’s nothing to get here yet. Add something first.'), btn('Okay', closeSheet, 'btn go')); return; }
  sound();
  store.set('trip', JSON.stringify({ start: Date.now(), list: current, ids: live.map((x) => x.id) }));
  render();
  tripSheet();
}
// The photo of a thing, or its emoji when it has none (or the photo is gone). With `i`, they pop up one after the other
function photoTile(x, i = -1) {
  const box = h('span', { class: 'shot' + (i < 0 ? '' : ' pops'), style: i < 0 ? null : 'animation-delay:' + Math.min(i, 10) * 55 + 'ms', 'aria-hidden': 'true' }, emojiOf(x));
  const show = (url) => { if (url) box.replaceChildren(h('img', { src: url, alt: '' })); };
  if (photoCache.has(x.photo)) show(photoCache.get(x.photo)); else if (x.photo) photos.get(x.photo).then(show).catch(() => {});
  return box;
}
function tripSheet() {
  const t = tripNow(), under = h('p', { class: 'muted', role: 'status' }), walker = h('div', { class: 'walker' }), road = h('div', { class: 'street', 'aria-hidden': 'true', svg: street() }), box = h('div');
  road.append(walker);
  const mine = () => items().filter((x) => !x.wish && !onWay(x) && listOf(x) === t.list && (t.ids.includes(x.id) || (!x.done && x.at > t.start)));
  const fresh = new Set(); // just ticked: these stay where they are for a moment, so nothing moves under the thumb
  let first = true; // the pictures pop up when the trip opens, not on every tap
  const tap = (x, e) => {
    const y = get(x.id), from = e?.currentTarget.getBoundingClientRect();
    if (!y) return;
    if (y.done) { fresh.delete(y.id); setDone(y, false); draw(); return; }
    fresh.add(y.id); setDone(y, true); coming.add(y.id); draw();
    fly(emojiOf(y), from || road.getBoundingClientRect(), walker, 0, () => {
      coming.delete(y.id);
      if (!road.isConnected) return;
      walk(mine());
      walker.querySelector('.p-thing')?.parentNode.lastChild.classList.add('new');
      mine().every((z) => z.done) ? dance(walker) : act(walker, 'catch', 620);
    });
  };
  const coming = new Set(); // on its way into the basket
  let there = '', legs;
  const walk = (list) => { // the basket so far, and how far along the street
    const got = list.filter((x) => x.done && !coming.has(x.id)), now = got.map((x) => x.id).join();
    if (now === there && walker.firstChild) return;
    walker.innerHTML = friend({ items: got.slice(-SLOTS.length).map(emojiOf) });
    const far = () => { const s = road.firstElementChild; s.style.transform = 'translateX(' + -(s.getBoundingClientRect().width - road.clientWidth) * (list.length ? got.length / list.length : 0) + 'px)'; };
    if (there || now) { walker.classList.add('walk'); clearTimeout(legs); legs = setTimeout(() => walker.classList.remove('walk'), 1000); }
    there = now;
    requestAnimationFrame(far);
  };
  const tile = (x, i) => h('li', { class: 'tile' + (x.done ? ' got' : '') + (x.urgent ? ' hot' : ''), style: '--c:' + GROUPS[groupOf(x)].color },
    h('button', { type: 'button', class: 'take', 'data-id': x.id, ariaPressed: String(!!x.done), onclick: (e) => tap(x, e) }, photoTile(x, first ? i : -1),
      h('span', {}, h('span', { class: 'name', dir: 'auto' }, x.name), ' ', x.qty && h('span', { class: 'qty' }, showQty(x.qty))), h('span', { class: 'info', dir: 'auto' }, [x.price && cash(cost(x)), x.note, x.steps?.map((s) => s.t).join(', ')].filter(Boolean).join(' · '))));
  const draw = () => {
    clearTimeout(settle);
    if (fresh.size) settle = setTimeout(() => { fresh.clear(); if (box.isConnected) draw(); }, 1500);
    const list = mine(), got = list.filter((x) => x.done), left = list.filter((x) => !x.done || fresh.has(x.id)).sort((a, b) => !!b.urgent - !!a.urgent), spent = sum(got, cost), focus = box.contains(document.activeElement) && document.activeElement.dataset.id;
    under.textContent = list.length && got.length === list.length ? 'That’s everything! Tap Finish.' : got.length + ' of ' + list.length + ' in the basket' + (spent ? ' · ' + cash(spent) : '');
    walk(list);
    const aisles = Object.keys(GROUPS).flatMap((g) => left.filter((x) => groupOf(x) === g)); // things that stand together come together
    const basket = got.filter((x) => !fresh.has(x.id));
    box.replaceChildren(...real([h('ul', { class: 'tiles' }, aisles.map(tile)), basket.length && [h3('🧺 In the basket'), h('div', { class: 'seg basket' }, basket.map((x) => btn([photoTile(x), h('span', { dir: 'auto' }, x.name)], () => tap(x), '', { 'data-id': x.id, 'aria-label': 'Put back ' + x.name })))]]));
    if (focus) [...box.querySelectorAll('[data-id]')].find((e) => e.dataset.id === focus)?.focus({ preventScroll: true });
    first = false;
  };
  const more = h('input', { class: 'field', dir: 'auto', maxLength: 200, autocomplete: 'off', enterKeyHint: 'done', placeholder: 'Forgot something?', 'aria-label': 'Add something to this trip' });
  const add = h('form', { class: 'with', style: 'margin-top:14px', onsubmit: (e) => { e.preventDefault(); const l = split(more.value).map(parse); more.value = ''; if (l.length) { feed(l); draw(); } } }, more, h('button', { class: 'btn' }, 'Add'));
  const away = () => { if (!mine().some((x) => x.done)) store.set('trip', null); closeSheet(); render(); }; // with nothing taken yet there is no trip to come back to
  const end = () => mine().some((x) => x.done) ? tripEnd(t, mine()) : away();
  sheet('Shopping', [h('div', { class: 'far' }, under, road), box, t.list === current && add], [btn('Close', away), btn('Finish', end, 'btn go')]);
  leave = away;
  draw();
  redraw = draw;
  navigator.wakeLock?.request('screen').then((w) => { if (box.isConnected) { wakeLock?.release().catch(() => {}); wakeLock = w; } else w.release(); }).catch(() => {}); // keeps the screen on in the store
}
$('sheet').addEventListener('close', () => { clearTimeout(settle); wakeLock?.release().catch(() => {}); wakeLock = null; });
function tripEnd(t, list) {
  const got = bought.filter((b) => b.at >= t.start), spent = sum(got, (b) => b.cost), left = list.filter((x) => !x.done);
  store.set('trip', null);
  const badges = got.length ? (game.trips++, earn(10)) : [];
  render();
  sheet('Home we go!', big(got.length, got.length === 1 ? 'thing bought' : 'things bought', [spent && '💰 About ' + cash(spent), got.length && '⭐ +10 XP for the trip', ...badges, left.length && plural(left.length, 'thing') + ' still to get']),
    [left.length ? btn('Rest tomorrow', () => { closeSheet(); moveTo(left, addDays(today(), 1), 'Moved to tomorrow'); }) : '', btn('Nice!', closeSheet, 'btn go')].filter(Boolean));
  if (got.length) confetti();
}

/* ---------- Recaps and history ---------- */
function stats(list) {
  const days = {}, groups = {}, most = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0], spent = sum(list, (b) => b.cost);
  for (const b of list) { const k = boughtDay(b), g = groupOfBought(b); days[k] = (days[k] || 0) + 1; groups[g] = (groups[g] || 0) + 1; }
  const best = most(days), top = most(groups);
  return [spent && '💰 Spent about ' + cash(spent), best && '🏆 Best day: ' + dateText(best[0], { weekday: 'long' }) + ' (' + best[1] + ')', top && GROUPS[top[0]].emoji + ' Mostly ' + GROUPS[top[0]].name.toLowerCase()].filter(Boolean);
}
const things = (n) => n === 1 ? 'thing bought' : 'things bought';
function weekSheet(from = weekStart(today())) {
  const list = bought.filter((b) => { const k = boughtDay(b); return k >= from && k < addDays(from, 7); }), run = streakWeeks();
  sheet(from === weekStart(today()) ? 'Your week' : 'Week of ' + dateText(from, { day: 'numeric', month: 'long' }), big(list.length, things(list.length), list.length ? [...stats(list), run > 1 && '🔥 ' + run + ' weeks in a row'] : ['A quiet week']),
    [btn('Week before', () => weekSheet(addDays(from, -7))), btn('Nice!', closeSheet, 'btn go')]);
}
function monthSheet(m = today().slice(0, 7)) {
  const list = bought.filter((b) => boughtDay(b).startsWith(m)), lines = stats(list), move = (n) => () => monthSheet(addMonths(m + '-01', n).slice(0, 7)), last = m >= today().slice(0, 7);
  sheet('Your month', big(list.length, things(list.length), list.length ? lines : ['Nothing bought yet'], h('div', { class: 'nav' }, btn('‹', move(-1), 'round', { 'aria-label': 'Month before' }), monthText(m), btn('›', move(1), 'round', { 'aria-label': 'Next month', disabled: last }))),
    [btn('Share as a picture', () => sharePicture(m, list.length, lines)), btn('Nice!', closeSheet, 'btn go')]);
}
async function sharePicture(m, n, lines) {
  const c = h('canvas', { width: 1080, height: 1350 }), g = c.getContext('2d'), css = getComputedStyle(document.documentElement), v = (k) => css.getPropertyValue(k).trim();
  const text = (t, y, font, max = 960) => { g.font = font; g.fillText(t, 540, y, max); }, plain = 'ui-rounded, -apple-system, system-ui, sans-serif', fun = '"Lilita One", ' + plain;
  const bg = g.createLinearGradient(0, 0, 1080, 1350);
  v('--hero').match(/#[0-9a-f]{6}/gi).forEach((x, i, l) => bg.addColorStop(i / (l.length - 1), x));
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
  g.textAlign = 'center'; g.fillStyle = v('--hero-text');
  text(monthText(m), 120, '72px ' + fun);
  text(String(n), 830, '290px ' + fun);
  text(things(n), 910, '700 54px ' + plain);
  lines.forEach((t, i) => {
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.roundRect(120, 965 + i * 108, 840, 90, 40); g.fill();
    g.fillStyle = v('--hero-text'); text(t, 1026 + i * 108, '600 44px ' + plain, 800);
  });
  const img = new Image();
  img.src = 'data:image/svg+xml,' + encodeURIComponent(friend({ items: bought.filter((b) => boughtDay(b).startsWith(m)).slice(-SLOTS.length).map(emojiOf) }).replace('<svg class="pal"', '<svg xmlns="http://www.w3.org/2000/svg" width="490" height="415"').replace(/<g class="p-(open|shut|wow|frown|santa|zzz)"/g, '<g display="none"'));
  try { await img.decode(); g.drawImage(img, 295, 150, 490, 415); } catch {}
  const file = new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], 'munchie-' + m + '.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
  else { download(file); toast('Picture saved'); }
}
function twice(text, sure, fn) { // a button that asks once more before something can't be undone
  const b = btn(text, () => { if (b.textContent === sure) fn(); else b.textContent = sure; });
  return b;
}
function historySheet() {
  let last = '';
  const row = (b) => {
    const again = btn('Again', () => { feed([{ name: b.name, ...(b.qty && { qty: b.qty }) }]); again.textContent = 'Added'; again.disabled = true; }, 'btn', { 'aria-label': 'Add ' + b.name + ' again' });
    const k = boughtDay(b), el = h('div', { class: 'opt' }, h('b', { dir: 'auto' }, b.name + (b.qty ? ' ' + showQty(b.qty) : '')), h('small', {}, b.cost && cash(b.cost)), again);
    if (k === last) return el;
    last = k;
    return [h('h3', { style: 'padding:0 14px' }, DayText(k)), el];
  };
  sheet('Bought history', bought.length ? opts(bought.slice(-300).reverse().map(row)) : muted('Buy something and it shows up here.'),
    [bought.length ? twice('Erase history', 'Tap again to erase', () => { bought = []; keep.bought(); render(); historySheet(); }) : '', btn('Done', closeSheet, 'btn go')].filter(Boolean));
}

/* ---------- Menu ---------- */
const THEMES = [['munchie', '🌼', 'Sunny', '#FFD23F', '#4A2060'], ['candy', '🍬', 'Candy', '#D92A68', '#5A1A4A'], ['ocean', '🌊', 'Ocean', '#0369A1', '#0B3B5C'], ['forest', '🌿', 'Forest', '#166534', '#12432A'],
  ['sunset', '🌅', 'Sunset', '#C74A0C', '#7C2D12'], ['lavender', '💜', 'Lavender', '#6D28D9', '#2E1A6E'], ['mono', '🖤', 'Mono', '#27272A', '#27272A'], ['christmas', '🎄', 'Christmas', '#A01818', '#7F1D1D']];
const dark = matchMedia('(prefers-color-scheme: dark)'), root = document.documentElement;
function paint() {
  const t = THEMES.find(([id]) => id === store.get('theme')) || THEMES[0], mode = store.get('mode') || (dark.matches ? 'dark' : 'light');
  root.dataset.theme = t[0]; root.dataset.mode = mode; root.dataset.text = store.get('text') || 'm';
  document.querySelector('meta[name=theme-color]').content = t[mode === 'dark' ? 4 : 3];
  $('mode').textContent = mode === 'dark' ? '☀️' : '🌙';
}
dark.addEventListener('change', paint);
$('mode').onclick = () => { store.set('mode', root.dataset.mode === 'dark' ? 'light' : 'dark'); paint(); };
$('menu').onclick = menuSheet;
function menuSheet() {
  const time = (k) => store.get(k) ? clockText(store.get(k)) : 'Off', on = (k, usual) => (store.get(k) || usual) === 'on' ? 'On' : 'Off';
  const flip = (emoji, text, k, usual) => { const b = opt(emoji, text, on(k, usual), () => { store.set(k, on(k, usual) === 'On' ? 'off' : 'on'); b.lastChild.textContent = on(k, usual); press(b, on(k, usual) === 'On'); if (k === 'sound') plop(); if (k === 'sort') render(); }, { ariaPressed: String(on(k, usual) === 'On') }); return b; };
  sheet('Menu', [opts(opt('🔍', 'Search', 'Everything', searchSheet), opt('📚', 'Lists', plural(lists.length, 'list'), listsSheet), opt('🏬', 'Online stores', plural(stores.length, 'store'), () => storesSheet()), opt('🔗', 'Daily Joy', pairCode() ? 'Connected' : 'Connect', pairSheet), opt('♻️', 'Recently removed', removed.length ? plural(removed.length, 'item') : 'Empty', binSheet)),
    h3('Look and sound'), opts(opt('🎨', 'Theme and text size', THEMES.find(([id]) => id === root.dataset.theme)[2], lookSheet), flip('🔊', 'Basket sounds', 'sound', 'off'), flip('🗂️', 'Sort into groups', 'sort', 'on')),
    h3('Reminders'), opts(flip('🔔', 'Ring at the set time', 'alarm', 'on'), opt('🌞', 'Morning briefing', time('brief'), () => timeSheet('brief')), opt('🌙', 'Evening wrap-up', time('wrap'), () => timeSheet('wrap')), opt('🎵', 'Test the chime', '', chime)),
    muted('These work while ' + APP + ' is open. For an alert when it’s closed, open an item, pick a day and add it to iPhone Calendar.', 'margin:8px 2px 0'),
    h3('Backup and moving phones'), opts(opt('📤', 'Export or share', 'Code, link, file', exportSheet), opt('📥', 'Import', 'Code, file, list', () => importSheet())),
    h3('More'), opts(Ears && flip('✨', 'Smart add (AI) for the microphone', 'smart', 'on'), opt('⚙️', 'More settings', 'Name, currency, voice', moreSheet), opt('👋', 'Replay the tour', '', () => tour(1)), opt('🔄', 'Check for updates', 'Version ' + VERSION, async () => { looked = 0; toast(await lookForUpdate() ? 'A new version is ready' : 'You have the latest version'); }))]);
}
function lookSheet() {
  const box = h('div', { class: 'themes' });
  box.append(...THEMES.map(([id, emoji, name]) => h('button', { type: 'button', ariaPressed: String(root.dataset.theme === id), onclick: (e) => { store.set('theme', id); paint(); for (const b of box.children) press(b, b === e.currentTarget); } }, h('i', { 'data-theme': id, 'data-mode': root.dataset.mode, 'aria-hidden': 'true', style: 'background:var(--hero)' }, emoji), name)));
  sheet('Look', [h3('Theme'), box, h3('Light or dark'), seg([['', 'Like my phone'], ['light', '☀️ Light'], ['dark', '🌙 Dark']], store.get('mode') || '', (v) => { store.set('mode', v || null); paint(); for (const i of box.querySelectorAll('i')) i.dataset.mode = root.dataset.mode; }),
    h3('Text size'), seg([['s', 'Small'], ['m', 'Normal'], ['l', 'Large'], ['xl', 'Largest']], store.get('text') || 'm', (v) => { store.set('text', v); paint(); })], backDone());
}
function moreSheet() {
  const input = (label, props) => h('label', { class: 'f' }, label, h('input', { class: 'field', autocomplete: 'off', dir: 'auto', ...props }));
  const tongue = h('select', { class: 'field', onchange: () => store.set('tongue', tongue.value) }, new Option('Same as my phone', ''), new Option('English', 'en-US'), new Option('العربية', 'ar-EG'));
  tongue.value = store.get('tongue') || '';
  sheet('More settings', [input('Your name', { id: 's-name', value: myName(), maxLength: 30, oninput: (e) => { store.set('name', tidy(e.target.value)); rest(); } }), input('Currency', { id: 's-money', value: money(), maxLength: 8, placeholder: 'EGP', oninput: (e) => { store.set('money', tidy(e.target.value)); render(); } }),
    Ears && h('label', { class: 'f' }, 'Voice language', tongue), h3('Weekend days'), seg([[6, WEEKENDS[6]], [5, WEEKENDS[5]], [4, WEEKENDS[4]]], weekendStart(), (v) => store.set('weekend', v))], backDone());
}
function timeSheet(kind) {
  const brief = kind === 'brief', now = store.get(kind) || '', own = h('input', { type: 'time', class: 'field', value: now, onchange: () => { if (isTime(own.value)) { store.set(kind, own.value); timeSheet(kind); } } });
  sheet(brief ? 'Morning briefing' : 'Evening wrap-up', [muted((brief ? 'A card with what to buy today, what is left over and which wishes are due.' : 'A card with what you bought today and what is left.') + ' It shows the first time you open ' + APP + ' after this time.'),
    seg([['', 'Off'], ...(brief ? ['07:00', '08:00', '09:00', '10:00'] : ['18:00', '20:00', '21:00', '22:00']).map((t) => [t, clockText(t)])], now, (v) => { store.set(kind, v || null); own.value = v; }), h('label', { class: 'f' }, 'Or another time', own)], backDone());
}
function searchSheet() {
  const out = h('div'), input = h('input', { id: 'find', class: 'field', type: 'search', dir: 'auto', autocomplete: 'off', placeholder: 'Milk, shoes, a note…', 'aria-label': 'Search', oninput: () => draw() });
  const draw = () => {
    const q = keyOf(tidy(input.value)), mine = q ? items().filter((x) => keyOf([x.name, x.note, x.qty, ...(x.steps || []).map((s) => s.t)].join(' ')).includes(q)) : [], seen = new Set(mine.map((x) => keyOf(x.name)));
    const old = q ? [...bought].reverse().filter((b) => { const k = keyOf(b.name); return k.includes(q) && !seen.has(k) && seen.add(k); }).slice(0, 20) : [], part = (t, l) => l.length > 0 && [h3(t), opts(l)];
    out.replaceChildren(...real([part('On your lists', mine.filter((x) => !x.wish).map((x) => mini(x, x.done ? 'Bought' : onWay(x) ? '📦 On the way' : lists.length > 1 ? lists.find((l) => l.id === listOf(x)).name : x.day && DayText(x.day)))),
      part('Wishes', mine.filter((x) => x.wish).map((x) => mini(x, x.done && 'Granted'))), part('Bought before', old.map((b) => mini(b, 'Add again', () => { closeSheet(); feed([{ name: b.name }]); }))),
      q && !mine.length && !old.length && muted('No “' + tidy(input.value) + '” anywhere.', 'margin-top:14px')]));
  };
  sheet('Search', [input, out], backDone());
  input.focus();
}
function useList(id) { current = id; store.set('current', id); day = ''; closeSheet(); go('list'); }
function listsSheet() {
  const live = items().filter((x) => !x.done && !x.wish), err = errLine(), name = h('input', { id: 'l-new', class: 'field', dir: 'auto', maxLength: 30, autocomplete: 'off', placeholder: 'New list, like Gifts', 'aria-label': 'New list name' });
  const add = (e) => {
    e.preventDefault();
    const n = tidy(name.value);
    if (!n) return;
    if (lists.some((l) => keyOf(l.name) === keyOf(n))) { err.textContent = 'You already have a list called ' + n + '.'; return; }
    const l = { id: newId(), name: n };
    lists.push(l);
    keep.lists();
    useList(l.id);
    toast('New items go into ' + n);
  };
  sheet('Lists', [opts(lists.map((l) => h('div', { class: 'opt', style: 'padding:0 6px 0 0' }, opt(l.id === current ? '✅' : '📝', l.name, String(live.filter((x) => listOf(x) === l.id).length), () => useList(l.id), { ariaPressed: String(l.id === current) }), btn('✏️', () => listSheet(l), 'round', { 'aria-label': 'Rename or delete ' + l.name })))),
    h('form', { class: 'with', style: 'margin-top:12px', onsubmit: add }, name, h('button', { class: 'btn' }, 'Add')), err]);
}
function listSheet(l) {
  const name = h('input', { id: 'l-name', class: 'field', value: l.name, dir: 'auto', maxLength: 30, autocomplete: 'off', 'aria-label': 'List name' });
  const drop = () => {
    const moved = items().filter((x) => listOf(x) === l.id);
    lists = lists.filter((x) => x !== l);
    keep.lists();
    if (current === l.id) { current = 'main'; store.set('current', current); }
    if (moved.length) change(moved.map((x) => [x.id, data({ ...x, list: '' })])); else render();
    listsSheet();
    toast(moved.length ? 'Its items moved to ' + lists.find((x) => x.id === 'main').name : 'List deleted');
  };
  sheet('Edit list', [name, l.id !== 'main' && btn('Delete this list', drop, 'btn solo')], [btn('Cancel', listsSheet), btn('Save', () => { l.name = tidy(name.value) || l.name; keep.lists(); render(); listsSheet(); }, 'btn go')]);
}
function binSheet() {
  const row = (r) => h('div', { class: 'opt' }, h('b', { dir: 'auto' }, r.item.name), h('small', {}, plural(Math.max(1, Math.ceil((r.at + 30 * DAY - Date.now()) / DAY)), 'day') + ' left'), btn('Restore', () => { $('toast').hidden = true; change([[r.id, r.item]]); say('Phew. Back in my tummy.'); binSheet(); }, 'btn', { 'aria-label': 'Restore ' + r.item.name }));
  if (!removed.length) { sheet('Recently removed', muted('Nothing here. Items you delete stay for 30 days.'), backDone()); return; }
  sheet('Recently removed', [muted('Deleted items stay here for 30 days.'), opts([...removed].reverse().map(row))],
    [twice('Delete all', 'Tap again to delete', () => { removed = []; keep.removed(); $('toast').hidden = true; binSheet(); }), btn('Restore all', () => { change(removed.map((r) => [r.id, r.item])); binSheet(); }, 'btn go')]);
}

/* ---------- Export and import ---------- */
const payload = (pics) => ({ app: 'munchie', v: 3, items: [...all], history: [...past], lists, bought, money: money(), name: myName(), theme: root.dataset.theme, wear: wear(), animal: animal(), game, ...(pics && { photos: pics }) });
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const to64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function makeCode() { // MU2 is gzipped JSON, MU1 plain JSON, both as base64url
  const raw = new TextEncoder().encode(JSON.stringify(payload()));
  return window.CompressionStream ? 'MU2.' + to64(await pipe(raw, new CompressionStream('gzip'))) : 'MU1.' + to64(raw);
}
async function readBackup(text) { // a file, a code or a transfer link -> the backup, or null
  text = text.trim();
  try {
    const m = text.match(/(?:#import=|^)(MU[12])\.([\w-]+)$/);
    if (m) { let u = from64(m[2]); if (m[1] === 'MU2') u = await pipe(u, new DecompressionStream('gzip')); text = new TextDecoder().decode(u); }
    const b = JSON.parse(text);
    return b?.app === 'munchie' && Array.isArray(b.items) ? b : null;
  } catch { return null; }
}
const copy = async (text, done) => { try { await navigator.clipboard.writeText(text); toast(done); return true; } catch { toast('I couldn’t copy that here'); return false; } };
async function exportSheet() {
  let code = '';
  const pics = {}, at = +store.get('backed'), backedUp = () => store.set('backed', Date.now());
  const link = () => location.origin + location.pathname + '#import=' + code;
  const asText = () => listName() + '\n' + here().filter((x) => !x.done && !onWay(x)).map((x) => '• ' + x.name + (x.qty ? ' ' + showQty(x.qty) : '')).join('\n');
  const share = async (what, text, done) => { if (!navigator.share) return copy(text, done); try { await navigator.share(what); return true; } catch (e) { return e.name !== 'AbortError' && copy(text, done); } };
  const save = async () => {
    const file = new File([JSON.stringify(payload(pics))], 'munchie-backup-' + today() + '.json', { type: 'application/json' });
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }); else download(file);
      backedUp();
      toast('Backup made. Keep the file somewhere safe.');
    } catch (e) { toast(e.name === 'AbortError' ? 'No backup saved' : 'I couldn’t save a backup. Please try again.'); }
  };
  const ways = [opt('💾', 'Save a backup file', 'With photos', save, { id: 'x-file' }), opt('📋', 'Copy a backup code', 'No photos', async () => { if (await copy(code, 'Copied. Paste it somewhere safe.')) backedUp(); }, { id: 'x-code' }),
    opt('🔗', 'Share a transfer link', 'No photos', async () => { if (await share({ url: link() }, link(), 'Link copied')) backedUp(); }, { id: 'x-link' })];
  sheet('Export or share', [muted('Everything lives only on this phone. ' + (at ? 'Last backup: ' + dateText(dayKey(new Date(at)), { day: 'numeric', month: 'long' }) + '.' : 'You haven’t saved a backup yet.')), opts(ways),
    h3('Send this list to someone'), opts(opt('💬', 'Share as text', 'WhatsApp, Notes…', () => share({ text: asText() }, asText(), 'List copied')))], backDone());
  // Photos and the code are made ready now, because iPhone only shares right at the tap, without waiting
  for (const w of ways) w.disabled = true;
  await Promise.allSettled([...items(), ...past.values()].filter((x) => x.photo).map(async (x) => { const url = await photos.get(x.photo); if (url) pics[x.photo] = url; }));
  code = await makeCode();
  for (const w of ways) w.disabled = false;
}
function importSheet(problem) {
  const box = h('textarea', { id: 'i-text', class: 'field', dir: 'auto', placeholder: 'Paste a backup code, or any list with one thing per line', 'aria-label': 'Backup code or list' }), err = errLine(problem);
  $('file').onchange = async () => {
    const file = $('file').files[0];
    $('file').value = '';
    if (!file) return;
    const b = file.size < 1e8 && await readBackup(await file.text());
    if (b) previewSheet(b); else err.textContent = 'That isn’t a ' + APP + ' backup. Nothing changed.';
  };
  sheet('Import', [box, btn('📁 Pick a backup file', () => $('file').click(), 'btn solo'), err], [btn('Back', menuSheet), btn('Next', () => { if (box.value.trim()) takeText(box.value); else err.textContent = 'Paste something first.'; }, 'btn go')]);
}
async function takeText(text) {
  const b = await readBackup(text);
  if (b) { previewSheet(b); return; }
  if (/MU[12]\.|"app"/.test(text)) { importSheet('That backup code is damaged or cut short. Nothing changed.'); return; }
  const found = split(text.replace(/^\s*(?:[•\-*–☐☑✓✅]|\d+[.)])\s*/gm, '')).slice(0, 200).map(parse).filter((x) => x.name);
  if (!found.length) { importSheet('I couldn’t find anything to add in that.'); return; }
  sheet('Add ' + plural(found.length, 'thing') + '?', [muted('To ' + listName()), opts(found.slice(0, 30).map((x) => h('div', { class: 'opt' }, h('i', { 'aria-hidden': 'true' }, emojiOf(x)), h('b', { dir: 'auto' }, x.name), h('small', {}, x.qty && showQty(x.qty))))), found.length > 30 && muted('and ' + (found.length - 30) + ' more', 'margin-top:8px')],
    [btn('Cancel', closeSheet), btn('Add them', () => { closeSheet(); feed(found); }, 'btn go')]);
}
$('paste').onclick = async () => {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch {}
  if (text.trim()) takeText(text); else importSheet();
};
function clean(b) { // nothing in a backup is trusted: every value is checked before it is used
  const ID = /^[a-z0-9]{1,40}$/i, arr = (a) => Array.isArray(a) ? a : [], text = (s, n = 80) => typeof s === 'string' ? s.trim().slice(0, n) : '', one = (v, ok) => typeof v === 'string' && ok(v) ? v : '';
  const time = (n) => Number.isFinite(n) && n > 0 ? Math.min(n, Date.now()) : 0, amount = (n) => Number.isFinite(n) && n > 0 && n < 1e8 ? n : 0, cat = (c) => one(c, (v) => Object.hasOwn(GROUPS, v)), id = (v) => one(v, (s) => ID.test(s));
  const pics = Object.entries(isObj(b.photos) ? b.photos : {}).filter(([k, url]) => id(k) && one(url, (u) => /^data:image\/jpeg;base64,[a-z\d+/=]+$/i.test(u))), have = new Set(pics.map(([k]) => k));
  const extra = (x) => ({ cat: cat(x.cat), price: amount(x.price), note: text(x.note, 500), link: safeLink(text(x.link, 2000)), photo: have.has(x.photo) || photoCache.has(x.photo) ? x.photo : '' });
  const item = (d) => data({ ...extra(d), name: tidy(text(d.name)), done: d.done === true, at: time(d.at) || Date.now(), asked: time(d.asked), qty: text(d.qty, 20), urgent: d.urgent === true, low: d.low === true, nag: d.nag === true, wish: d.wish === true, list: id(d.list), shop: text(d.shop, 40), ordered: one(d.ordered, isDay), due: one(d.due, isDay),
    day: one(d.day, isDay), time: one(d.time, isTime), rep: one(d.rep, isRep), back: isRep(d.rep) ? one(d.back, isDay) : '', date: isRep(d.rep) && d.date >= 1 && d.date <= 31 ? Math.floor(d.date) : 0, by: one(d.by, (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v)), steps: arr(d.steps).filter((s) => text(s?.t)).slice(0, 30).map((s) => ({ t: text(s.t), d: s.d === true })) });
  return {
    pics,
    items: arr(b.items).filter((x) => Array.isArray(x) && id(x[0]) && text(x[1]?.name)).map(([k, d]) => [k, item(d)]),
    history: arr(b.history).filter((x) => Array.isArray(x) && text(x[1]?.name)).map(([, p]) => ({ ...Object.fromEntries(Object.entries(extra(p)).filter(([, v]) => v)), name: tidy(text(p.name)), n: Math.max(0, Math.floor(+p.n) || 0), ...(typeof p.fav === 'boolean' && { fav: p.fav }) })),
    bought: arr(b.bought).filter((x) => text(x?.name) && time(x.at)).map((x) => ({ id: id(x.id), name: tidy(text(x.name)), at: time(x.at), ...(cat(x.cat) && { cat: x.cat }), ...(text(x.qty, 20) && { qty: text(x.qty, 20) }), ...(amount(x.cost) && { cost: x.cost }), ...(x.wish === true && { wish: true }) })),
    lists: arr(b.lists).filter((l) => id(l?.id) && tidy(text(l.name, 30))).map((l) => ({ id: l.id, name: tidy(text(l.name, 30)) })),
    game: isObj(b.game) ? cleanGame(b.game) : null,
    settings: { money: text(b.money, 8), name: text(b.name, 30), theme: one(b.theme, (v) => THEMES.some(([k]) => k === v)), wear: one(b.wear, (v) => WEAR.some((w) => w.id === v)), animal: one(b.animal, (v) => Object.hasOwn(ANIMALS, v)) }
  };
}
function previewSheet(raw) {
  const b = clean(raw), known = new Set([...lists, ...b.lists].map((l) => l.id)), same = (d) => (d.wish ? 'wish' : known.has(d.list) ? d.list : 'main') + ' ' + keyOf(d.name);
  const ids = new Set(all.keys()), names = new Set([...all.values()].map(same)), add = b.items.filter(([id, d]) => !ids.has(id) && !names.has(same(d)) && names.add(same(d)) && ids.add(id));
  const take = async () => {
    for (const [id, url] of b.pics) await photos.put(id, url).catch(() => {});
    for (const l of b.lists) if (!lists.some((x) => x.id === l.id)) lists.push(l);
    keep.lists();
    const seen = new Set(bought.map((x) => x.at + x.name));
    bought = [...bought, ...b.bought.filter((x) => !seen.has(x.at + x.name))].sort((x, y) => x.at - y.at);
    keep.bought();
    for (const p of b.history) { const old = past.get(keyOf(p.name)); past.set(keyOf(p.name), { ...p, ...old, n: Math.max(p.n, old?.n || 0) }); }
    keep.past();
    if (b.game) { // progress only ever goes up
      for (const k of COUNTS) game[k] = Math.max(game[k], b.game[k]);
      game.badges = { ...b.game.badges, ...game.badges };
      game.paid = { ...b.game.paid, ...game.paid };
      keep.game();
    }
    for (const [k, v] of Object.entries(b.settings)) if (v && !store.get(k)) store.set(k, v);
    paint();
    if (add.length) change(add); else render();
    closeSheet();
    toast(add.length ? 'Brought in ' + plural(add.length, 'item') : 'Everything in there is already here');
  };
  sheet('Bring this in?', [muted('It adds what’s missing and never replaces what’s here.'), big(add.length, add.length === 1 ? 'new item' : 'new items', [plural(b.bought.length, 'thing') + ' in the bought history', b.game && 'Level ' + levelOf(b.game.xp) + ', ' + plural(Object.keys(b.game.badges).length, 'badge')]),
    add.length > 0 && h('div', { style: 'margin-top:12px' }, opts(add.slice(0, 8).map(([, d]) => h('div', { class: 'opt' }, h('i', { 'aria-hidden': 'true' }, emojiOf(d)), h('b', { dir: 'auto' }, d.name))), add.length > 8 && h('div', { class: 'opt' }, 'and ' + (add.length - 8) + ' more')))],
  [btn('Cancel', closeSheet), btn('Import', take, 'btn go')]);
}
