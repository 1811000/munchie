// Smart add: an AI on the small server that Daily Joy also uses turns a spoken sentence into things to buy.
// Only the microphone uses it. When you stop talking it shows what it understood, and one tap adds it. When Smart add
// is off, offline, not set up or slow, parse.js reads the words instead.
const SMART_SERVER = 'https://dailyjoy-push.asser1811.workers.dev/shop';
let smartDown = false; // the server said it isn't set up; asked again the next time the app opens
const smartOn = () => store.get('smart') !== 'off';
function smartCode() { // a random code, only used to count this phone's daily turns
  if (!/^[a-z0-9]{16}$/.test(store.get('code') || '')) store.set('code', [...crypto.getRandomValues(new Uint8Array(16))].map((n) => (n % 36).toString(36)).join(''));
  return store.get('code');
}
function smartNote(then) { // shown once, before the first use, and again when what is sent changes (2: the recording itself)
  const choose = (on) => () => { store.set('smartnote', '2'); store.set('smart', on ? 'on' : 'off'); closeSheet(); then(); };
  sheet('✨ Smart add', [
    muted('When you use the microphone, a recording of what you say goes to an AI. It knows Arabic from English by itself, and sorts what you said into separate things, amounts and days, in English. It also gets the names, amounts and days on this list, so you can say “I already got the milk”. Nothing is stored there.'),
    muted('What you type never leaves your phone. You can turn this off any time in the menu.', 'margin-top:10px')],
  [btn('Turn it off', choose(false)), btn('Got it', choose(true), 'btn go')]);
}

// Gives back what the AI understood, or null
async function askSmart(text) {
  if (!smartOn() || smartDown || navigator.onLine === false || text.length < 3) return null;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000), now = new Date();
  try {
    const r = await fetch(SMART_SERVER, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal,
      body: JSON.stringify({
        text: text.replace(new RegExp('\\b(?:next|this)\\s+(' + WD + ')\\b', 'gi'), '$1'), code: smartCode(),
        now: today() + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()), weekday: WEEKDAYS[now.getDay()],
        open: here().filter((x) => !x.done).slice(0, 60).map((x) => ({ id: x.id, name: x.name, qty: x.qty, date: x.day }))
      })
    });
    if (r.status === 503 || r.status === 404) smartDown = true;
    if (r.status === 429) toast('Smart add is used up for today');
    return r.ok ? readSmart(await r.json()) : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
// The answer is checked again here: anything odd is dropped, never saved
function readSmart(answer) {
  const REP = { daily: 'd1', weekly: 'd7', biweekly: 'd14', monthly: 'm1' }, text = (s, n) => typeof s === 'string' ? tidy(s).slice(0, n) : '';
  const list = (Array.isArray(answer?.items) ? answer.items : []).filter(isObj).slice(0, 40).map((t) => {
    const old = t.id && get(String(t.id)), act = ['change', 'bought', 'remove'].includes(t.act) ? t.act : t.act === 'wish' ? 'wish' : 'add', x = { name: text(t.name, 80) };
    if (act !== 'add' && act !== 'wish') {
      if (!old || old.done) return null;
      if (act !== 'change') return { act, old, x: {} };
      delete x.name;
    }
    if (!old && !x.name) return null;
    if (text(t.qty, 20) && t.qty !== '1') x.qty = text(t.qty, 20);
    if (t.price > 0 && t.price < 1e8) x.price = Math.round(t.price * 100) / 100;
    if (text(t.note, 200)) x.note = text(t.note, 200);
    if (act === 'wish') { return { act, x: intoNote({ ...x, by: text(t.month, 7) }) }; }
    if (isDay(t.date) && t.date >= today()) x.day = t.date;
    if (isTime(t.time)) x.time = t.time;
    if (Object.hasOwn(REP, t.repeat)) x.rep = REP[t.repeat];
    if (x.time && !x.day && !old?.day) x.day = x.time > new Date().toTimeString().slice(0, 5) ? today() : addDays(today(), 1);
    if (t.priority === 'high') x.urgent = true;
    if (t.priority === 'low') x.low = true;
    if (old) {
      if (['low', 'normal', 'high'].includes(t.priority)) { x.urgent = t.priority === 'high'; x.low = t.priority === 'low'; }
      for (const k in x) if ((x[k] || '') === (old[k] || '')) delete x[k];
      return Object.keys(x).length ? { act, old, x } : null;
    }
    if (Object.hasOwn(GROUPS, t.group) && t.group !== 'other' && t.group !== guess(x.name) && !past.get(keyOf(x.name))?.cat) x.cat = t.group;
    return { act, x };
  });
  return list.filter(Boolean);
}

// The same, read on the phone by parse.js
function readPlain(text) {
  const parts = split(spoken(text).slice(0, 2000)), told = parts.length === 1 && command(parts[0]), old = told && findTold(told);
  if (old) return [{ act: told.act, old, x: {} }];
  return parts.map((s) => { const w = parseWish(s); return w ? { act: 'wish', x: w } : { act: 'add', x: parse(s) }; }).filter((t) => t.x.name);
}

// Shows what was understood; nothing is saved before the tap on Add
function smartSheet(list) {
  const DOES = { change: '✏️ Change', bought: '✅ Bought', remove: '🗑️ Take off the list', wish: '💫 Wish' };
  const row = (t) => {
    const x = t.act === 'add' ? { ...picked(), ...t.x } : t.x, name = t.old ? t.old.name : x.name;
    const about = [DOES[t.act], x.day && '📅 ' + DayText(x.day), x.time && '🕒 ' + clockText(x.time), x.rep && '🔁 ' + repText(x.rep), x.price && cash(x.price), x.urgent ? '🔥 Need it now' : x.low ? '🌿 No rush' : (x.urgent === false || x.low === false) && '⭐ Normal', x.note];
    return h('div', { class: 'opt smart' }, h('i', { 'aria-hidden': 'true' }, emojiOf(t.old || x)),
      h('div', {}, h('b', { dir: 'auto' }, name + (x.qty ? ' ' + showQty(x.qty) : '')), h('small', { dir: 'auto' }, about.filter(Boolean).join(' · '))),
      btn('✕', () => { list = list.filter((y) => y !== t); if (list.length) draw(); else leave(); }, 'round', { 'aria-label': 'Leave out ' + name }));
  };
  const draw = () => {
    const adds = list.every((t) => t.act === 'add' || t.act === 'wish');
    sheet('✨ Here’s what I heard', [muted('Tap ✕ to leave one out.'), opts(list.map(row))],
      [btn('Cancel', () => leave()), btn(adds ? 'Add ' + (list.length > 1 ? 'all ' + list.length : 'it') : 'Do it', () => { closeSheet(); saveSpoken(() => smartSave(list)); }, 'btn go')]);
    leave = () => { closeSheet(); say('Okay, nothing added.'); };
  };
  draw();
}
function smartSave(list) {
  const of = (act) => list.filter((t) => t.act === act && (!t.old || get(t.old.id))), adds = of('add').map((t) => ({ ...picked(), ...t.x })), wishes = of('wish').map((t) => t.x), edits = of('change'), gone = of('remove');
  for (const x of adds) if (x.urgent && x.low) delete x.low;
  if (edits.length) change(edits.map((t) => [t.old.id, data({ ...get(t.old.id), ...t.x })]));
  for (const t of gone) discard(get(t.old.id));
  if (wishes.length) addWishes(wishes);
  if (adds.length) feed(adds);
  for (const t of of('bought')) setDone(get(t.old.id), true);
}
// One message says what happened, and its Undo takes all of it back. Only adding needs no message
function saveSpoken(save) {
  const old = new Map(all), lines = new Set(bought);
  save();
  const ids = [...new Set([...old.keys(), ...all.keys()])].filter((id) => old.get(id) !== all.get(id));
  if (!ids.length) return;
  const did = { Added: [], Wished: [], Changed: [], Bought: [], Deleted: [] };
  for (const id of ids) {
    const was = old.get(id), is = all.get(id);
    did[!is ? 'Deleted' : is.done && !was?.done ? 'Bought' : was && !was.done ? 'Changed' : is.wish ? 'Wished' : 'Added'].push((is || was).name + (is?.qty && !is.done ? ' ' + showQty(is.qty) : '') + (is?.day && !is.done ? ' (' + dayText(is.day) + ')' : ''));
  }
  if (did.Added.length === ids.length) return; // new things show on the list by themselves, and a swipe takes one off
  toast(Object.entries(did).filter(([, l]) => l.length).map(([k, l]) => (k === 'Wished' ? 'New wish: ' : k + ' ') + (l.length > 3 ? plural(l.length, 'thing') : l.join(', '))).join(' · '), () => {
    change(ids.map((id) => [id, old.get(id) || null]));
    bought = bought.filter((b) => lines.has(b)); keep.bought(); render();
  });
}
