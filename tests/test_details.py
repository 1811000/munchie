"""Several at once, quantities, notes, links, photos, prices, urgent, swipes, lists and bought history."""
import base64, functools, http.server, json, os, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory=str(Path(__file__).resolve().parent.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
now = int(time.time() * 1000)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    c = b.new_context(viewport={'width': 390, 'height': 760}, has_touch=True, timezone_id='Africa/Cairo', locale='en-US', service_workers='block')
    g = c.new_page(); g.set_default_timeout(5000); errs = []
    g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(f'http://localhost:{srv.server_port}/', wait_until='domcontentloaded')
    # a list and history saved by the previous version
    g.evaluate("([i, h]) => { localStorage.setItem('munchie-items', i); localStorage.setItem('munchie-history', h) }", [
        json.dumps([['a1', {'name': 'Oat milk', 'done': False, 'at': now - 9}], ['a2', {'name': 'Tent', 'done': False, 'at': now - 8, 'cat': 'web'}]]),
        json.dumps([['oat milk', {'name': 'Oat milk', 'n': 3}], ['shampoo', {'name': 'Shampoo', 'n': 1}]])])
    load = lambda: (g.reload(wait_until='domcontentloaded'), g.wait_for_timeout(250))
    shot = lambda n: SHOTS and (g.wait_for_timeout(700), g.screenshot(path=f'{SHOTS}/{n}.png'))
    names = lambda: g.locator('li .name').all_inner_texts()
    heads = lambda: g.locator('li h3').all_inner_texts()
    row = lambda n: g.locator('li', has=g.get_by_text(n, exact=True))
    saved = lambda: {d['name']: d for _, d in json.loads(g.evaluate("localStorage.getItem('munchie-items')"))}
    def add(t): g.fill('#new', t); g.press('#new', 'Enter'); g.wait_for_timeout(60)
    save = lambda: (g.click('#e-form button:text("Save")'), g.wait_for_timeout(120))
    load(); assert sorted(names()) == ['Oat milk', 'Tent']

    # several at once, with quantities, urgency and a link; commas in numbers and links stay
    add('2 milk, 1,5 kg rice,eggs x12، ٣ عيش, batteries!, mug https://shop.example/a,b?c=1, oat milk'); s = saved()
    assert s['milk']['qty'] == '2' and s['rice']['qty'] == '1,5 kg' and s['eggs']['qty'] == '12' and s['عيش']['qty'] == '3', s
    assert s['batteries']['urgent'] and s['mug']['link'] == 'https://shop.example/a,b?c=1' and len(s) == 8, s
    assert heads()[0] == 'Need now' and names()[0] == 'batteries' and '×2' in row('milk').inner_text()
    for t, want in {'7 up': ('7 up', None), '3 in 1 coffee': ('3 in 1 coffee', None), 'iPhone 15 case': ('iPhone 15 case', None), '2 bottles of water': ('water', '2 bottles'), '1 box of tea': ('tea', '1 box'), '4x soap': ('soap', '4')}.items():
        add(t); d = saved()[want[0]]; assert d.get('qty') == want[1], (t, d)
    # duplicates, and a duplicate that brings a quantity
    n = len(names()); add('Milk'); assert len(names()) == n and 'Already' in g.inner_text('#says')
    add('5 MILK'); assert saved()['milk']['qty'] == '5' and len(names()) == n
    # suggestions follow the last item typed, and keep what came before it
    g.fill('#new', 'lamp, 2 sha'); assert g.locator('#quick button').all_inner_texts() == ['Shampoo']
    g.click('#quick button'); assert saved()['Shampoo']['qty'] == '2' and 'lamp' in names() and g.input_value('#new') == ''
    # a pasted list
    g.evaluate("() => { const d = new DataTransfer(); d.setData('text', 'plates\\nforks\\n'); const e = new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }); document.getElementById('new').dispatchEvent(e) }")
    assert g.input_value('#new') == 'plates, forks'; g.fill('#new', '')

    # details: price, note, link, photo, group kept
    row('Tent').locator('.pen').click(); shot('sheet')
    g.fill('#e-price', '1,250.50'); g.fill('#e-qty', '2'); g.fill('#e-note', '<b>Green</b>, 3 people'); g.fill('#e-link', 'javascript:alert(1)')
    save(); assert "doesn’t look right" in g.inner_text('#e-say')
    g.fill('#e-link', 'shop.example/tent'); assert g.inner_text('#e-price-label') == 'Price each'
    png = base64.b64decode(g.evaluate("() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = 'teal'; x.fillRect(0, 0, 1600, 800); return c.toDataURL('image/png').split(',')[1] }"))
    g.set_input_files('#e-file', {'name': 'x.png', 'mimeType': 'image/png', 'buffer': png}); g.wait_for_selector('#e-pic img:not([hidden])'); g.wait_for_timeout(200); shot('sheet2'); save()
    d = saved()['Tent']; assert d['price'] == 1250.5 and d['link'] == 'https://shop.example/tent' and d['cat'] == 'web' and d['photo'], d
    assert '2,501 EGP · <b>Green</b>' in row('Tent').inner_text() and g.inner_text('#total').startswith('About 2,501 EGP + '), g.inner_text('#total')
    row('milk').locator('.pen').click(); g.fill('#e-price', '٣٠٫٥'); save(); assert saved()['milk']['price'] == 30.5 and 'About 2,654 EGP' in g.inner_text('#total')
    load(); row('Tent').locator('.pic').click(); assert g.evaluate("document.querySelector('#view img').naturalWidth") == 1000; g.click('#view button')
    assert row('Tent').locator('.link').get_attribute('href') == 'https://shop.example/tent'
    shot('list')

    # swipes: right is urgent, left is bought, a small or upward move does nothing
    def swipe(n, dx, dy=0):
        r = row(n).locator('.card'); r.scroll_into_view_if_needed(); q = r.bounding_box(); x, y = q['x'] + 170, q['y'] + q['height'] / 2
        cdp = c.new_cdp_session(g); pt = lambda i: [{'x': x + dx * i / 8, 'y': y + dy * i / 8}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pt(0)})
        for i in range(1, 9): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pt(i)})
        if dx == 121: shot('swipe')
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); g.wait_for_timeout(150)
    swipe('Tent', 121); assert saved()['Tent'].get('urgent') and not saved()['Tent']['done']
    swipe('Tent', 121); assert not saved()['Tent'].get('urgent')
    swipe('Tent', -50); swipe('Tent', 10, -60); assert not saved()['Tent']['done']
    swipe('Tent', -130); assert saved()['Tent']['done']
    swipe('Tent', -130); assert not saved()['Tent']['done'] and g.evaluate("JSON.parse(localStorage['munchie-bought']).length") == 0

    # bought history, and adding again brings the details back
    row('Tent').locator('.tick').click(); g.click('#clear'); assert 'Tent' not in saved()
    g.click('#more'); g.click('#past-open'); assert 'This month: 1 thing, about 2,501 EGP' in g.inner_text('#spent'); shot('bought')
    g.click('#bought button'); g.click('#history-close'); d = saved()['Tent']; assert d['price'] == 1250.5 and d['qty'] == '2' and d['photo'] and d['note'], d

    # lists
    assert not g.is_visible('#tabs'); g.click('#more'); shot('menu2'); g.fill('#list-new', 'Gifts'); g.press('#list-new', 'Enter'); g.click('#close')
    assert names() == [] and g.is_visible('#tabs'); add('Tent, Lego'); assert sorted(names()) == ['Lego', 'Tent']; shot('gifts')
    load(); assert sorted(names()) == ['Lego', 'Tent']
    row('Lego').locator('.pen').click(); g.select_option('#e-list', 'main'); save(); assert names() == ['Tent']
    g.click('#tabs button >> nth=0'); assert 'Lego' in names() and names().count('Tent') == 1

    # backup carries everything, including photos and lists
    g.click('#more'); g.wait_for_timeout(200)
    g.evaluate("() => { navigator.canShare = () => true; navigator.share = async (d) => { window.shared = await d.files[0].text() } }"); g.click('#save'); g.wait_for_timeout(200)
    text = g.evaluate('window.shared')
    if not text:
        with g.expect_download() as dl: g.click('#save')
        text = Path(dl.value.path()).read_text()
    full = json.loads(text); assert len(full['photos']) == 1 and len(full['lists']) == 2 and full['bought']
    keep = g.evaluate("['munchie-items','munchie-lists','munchie-bought'].map(k => localStorage[k])")
    g.evaluate("() => { localStorage.clear(); return new Promise(r => { const q = indexedDB.deleteDatabase('munchie'); q.onsuccess = q.onblocked = r }) }"); load(); load(); assert names() == []
    g.click('#more'); g.set_input_files('#file', {'name': 'b.json', 'mimeType': 'application/json', 'buffer': text.encode()}); g.wait_for_timeout(500)
    got = g.evaluate("['munchie-items','munchie-lists','munchie-bought'].map(k => localStorage[k])")
    norm = lambda a: [sorted(json.dumps(x, sort_keys=True) for x in json.loads(v)) for v in a]
    assert norm(got) == norm(keep), (got, keep)
    # deleting a list keeps its items
    g.click('#lists button'); g.click('#close'); assert not g.is_visible('#tabs') and names().count('Tent') == 2
    load(); g.wait_for_timeout(200); assert row('Tent').locator('.pic').first.is_visible()
    g.set_viewport_size({'width': 340, 'height': 600}); assert g.evaluate('document.documentElement.scrollWidth') <= 340
    row('Lego').locator('.pen').click(); assert g.evaluate("(e => e.scrollWidth <= e.clientWidth)(document.getElementById('edit'))")
    assert not errs, errs
    print('ok'); b.close()
