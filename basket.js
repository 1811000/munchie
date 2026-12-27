// Things to buy that come from Daily Joy. The two apps can't see each other on an iPhone, so they pass through the small server
// that Smart add also uses, under a random code made here and pasted once in Daily Joy. Without a code nothing is asked or sent.
const BASKET_SERVER = SMART_SERVER.replace(/shop$/, 'basket/take');
const pairCode = () => /^[a-z0-9]{20}$/.test(store.get('pair') || '') ? store.get('pair') : '';
const newPair = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (n) => 'abcdefghijklmnopqrstuvwxyz234567'[n % 32]).join('');
const isBatch = (b) => isObj(b) && typeof b.id === 'string' && Array.isArray(b.items);
let fetching = false, askedAt = 0;

// Not while something is being typed, said or looked at: the list must not change under the finger
const free = () => !document.hidden && topmost() === document.body && !tripNow() && !ears && !$('new').value;
async function takeBasket() {
  const code = pairCode();
  if (!code || fetching || navigator.onLine === false || !free() || Date.now() - askedAt < 5000) return;
  fetching = true; askedAt = Date.now();
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
  const got = () => store.json('taken', Array.isArray, []); // what is already here; the server forgets those
  const ask = async () => {
    const r = await fetch(BASKET_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal, body: JSON.stringify({ code, got: got() }) });
    const l = r.ok ? (await r.json())?.batches : [], had = got();
    return (Array.isArray(l) ? l : []).filter((b) => isBatch(b) && !had.includes(b.id));
  };
  try {
    const fresh = await ask(), list = fresh.flatMap((b) => b.items).filter((t) => typeof t === 'string').slice(0, 100).map((t) => parse(tidy(t).slice(0, 120))).filter((x) => x.name);
    if (!fresh.length || !free() || pairCode() !== code) return; // still waiting on the server for the next time
    store.set('taken', JSON.stringify([...got(), ...fresh.map((b) => b.id)].slice(-50)));
    if (list.length) { feed(list); say('Daily Joy sent ' + (list.length === 1 ? list[0].name : plural(list.length, 'thing')) + '!', 'happy'); }
    await ask(); // tells the server that they are here
  } catch { /* offline or slow: the next time */ } finally { clearTimeout(timer); fetching = false; }
}
function pairSheet() {
  const code = pairCode();
  if (!code) {
    sheet('Connect Daily Joy', muted('Write “buy milk and eggs” in Daily Joy, and send it to this list with one tap. What you send waits on the small server both apps use until Basket Joy picks it up.'),
      [btn('Not now', menuSheet), btn('Connect', () => { store.set('pair', newPair()); pairSheet(); }, 'btn go')]);
    return;
  }
  const show = h('p', { class: 'big', style: 'padding:16px;font-weight:800;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all;-webkit-touch-callout:default' }, 'BJ1.' + code);
  sheet('Connect Daily Joy', [muted('Copy this code, then paste it in Daily Joy once. Keep it to yourself: whoever has it can add to your list.'), show,
    btn('📋 Copy the code', () => copy('BJ1.' + code, 'Copied. Paste it in Daily Joy.'), 'btn solo'),
    btn('Disconnect', () => { store.set('pair', null); menuSheet(); toast('Daily Joy is disconnected', () => store.set('pair', code)); }, 'btn solo')], btn('Done', closeSheet, 'btn go'));
}
