// Find a photo: searches the web for a picture of an item, through the small server that Smart add also uses.
// It only runs when asked. The server gets the words searched for, and sends back a few small pictures; the one tapped is kept on the phone.
const PHOTO_SERVER = SMART_SERVER.replace(/shop$/, 'photo');
const PHOTO_ERRORS = { 429: 'That’s enough photo searches for now. Try again later.', 402: 'This month’s photo searches are used up.', 503: 'Photo search isn’t set up yet.', 404: 'Photo search isn’t set up yet.' };

// Gives back { pics: [{ src, title }] } or { error }
async function askPhotos(words) {
  if (navigator.onLine === false) return { error: 'You’re offline. Photo search needs the internet.' };
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 25000);
  try {
    const r = await fetch(PHOTO_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal, body: JSON.stringify({ q: words, code: smartCode() }) });
    if (!r.ok) return { error: PHOTO_ERRORS[r.status] || 'The search didn’t work. Try again in a moment.' };
    const got = await r.json();
    return { pics: (Array.isArray(got?.photos) ? got.photos : []).filter((p) => isObj(p) && /^data:image\/(jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(p.src)).slice(0, 6).map((p) => ({ src: p.src, title: typeof p.title === 'string' ? tidy(p.title).slice(0, 80) : '' })) };
  } catch { return { error: 'The search didn’t work. Try again in a moment.' }; } finally { clearTimeout(timer); }
}

// The part of the Edit sheet that searches. pick gets the chosen picture, ready to save
function photoFinder(nameNow, pick) {
  let turn = 0, asked = '';
  const box = h('div', { class: 'finder', hidden: true }), found = h('div', { class: 'found' }), note = h('p', { class: 'muted', role: 'status' });
  const words = h('input', { class: 'field', id: 'e-find', dir: 'auto', maxLength: 80, autocomplete: 'off', enterKeyHint: 'search', 'aria-label': 'Search for a photo of', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } } });
  async function search() {
    const q = tidy(words.value), mine = ++turn;
    if (!q) { note.textContent = 'Type what to look for.'; return; }
    words.blur();
    asked = q; found.replaceChildren(); note.textContent = 'Looking for photos…';
    const { pics = [], error } = await askPhotos(q);
    if (mine !== turn) return;
    note.textContent = error || (pics.length ? 'Tap the right one.' : 'Nothing found. Try other words, like the brand.');
    found.replaceChildren(...pics.map((p, i) => btn(h('img', { src: p.src, alt: '' }), async () => {
      try { const url = await shrink(await (await fetch(p.src)).blob()); if (mine !== turn) return; close(); pick(url); } catch { note.textContent = 'That one didn’t open. Try another.'; }
    }, '', { 'aria-label': p.title || 'Photo ' + (i + 1) })));
  }
  const close = () => { turn++; asked = ''; box.hidden = true; found.replaceChildren(); };
  box.append(h('div', { class: 'with' }, words, btn('Search', search)), note, found);
  return { box, close, open() {
    const n = tidy(nameNow());
    box.hidden = false;
    if (!asked || n !== asked) { words.value = n; search(); }
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } };
}
