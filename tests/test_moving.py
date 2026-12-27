"""Backups in every form, bad ones, pasted lists, offline use and the update bar."""
import re
from app import *
ITEMS = [['a1', {'name': 'Milk', 'done': False, 'at': now(), 'day': '2030-01-02', 'time': '10:00', 'rep': 'd7', 'steps': [{'t': 'x', 'd': True}]}], ['w1', {'name': 'Boat', 'done': False, 'at': now(), 'wish': True, 'by': '2030-06'}], ['g1', {'name': 'Mug', 'done': False, 'at': now(), 'list': 'gifts'}]]
FULL = {'items': ITEMS, 'lists': [{'id': 'main', 'name': 'My list'}, {'id': 'gifts', 'name': 'Gifts'}], 'bought': [{'id': 'q', 'name': 'Tea', 'at': now() - DAY, 'cost': 5}], 'name': 'Habiba', 'theme': 'ocean', 'game': {'xp': 400, 'total': 30, 'badges': {'first': '2026-01-01'}}}
with app() as p:
    g = p.open(FULL, permissions=['clipboard-read', 'clipboard-write'])
    g.evaluate('exportSheet()'); g.wait_for_selector('#x-code:enabled'); g.click('#x-code'); g.wait_for_timeout(100); code = g.evaluate('navigator.clipboard.readText()'); assert code.startswith('MU2.')
    with g.expect_download() as d: g.click('#x-file')
    file = Path(d.value.path()).read_text()

    def bring(g, text):
        g.evaluate('importSheet()'); g.fill('#i-text', text); tap(g, 'Next'); g.wait_for_timeout(150)
    for text, path in [(code, ''), (p.url + '#import=' + code, ''), (file, ''), (None, '#import=' + code)]:
        n = p.open(path=path)
        if text: bring(n, text)
        else: n.wait_for_timeout(1200)
        tap(n, 'Import'); n.wait_for_timeout(200)
        eq({k: v for k, v in saved(n).items()}, {d['name']: d for _, d in ITEMS})
        eq((n.evaluate('document.documentElement.dataset.theme'), saved(n, 'game')['xp'], len(saved(n, 'bought'))), ('ocean', 400, 1))
        bring(n, code); assert '0\n' in n.inner_text('#sheet .big'), 'a second time adds nothing'
    # a backup from the previous version
    old = json.dumps({'app': 'munchie', 'v': 2, 'items': [['o1', {'name': 'Old lamp', 'done': False, 'at': now(), 'price': 9}]], 'history': [['old lamp', {'name': 'Old lamp', 'n': 2}]], 'lists': [], 'bought': [], 'money': 'EGP', 'photos': {}})
    n = p.open(); bring(n, old); tap(n, 'Import'); n.wait_for_timeout(100); eq(saved(n)['Old lamp']['price'], 9)
    # bad ones change nothing and leave no harm
    for bad in [code[:-30], '{"app":"munchie"', 'MU2.!!!']: bring(n, bad); assert 'damaged' in n.inner_text('#sheet .err'), bad
    evil = json.dumps({'app': 'munchie', 'items': [['e1', {'name': '<img src=x onerror=boom()>', 'link': 'javascript:boom()', 'cat': '__proto__', 'day': '2026-99-99', 'rep': 'd0', 'time': 5, 'steps': 7, 'price': 'x', 'by': '<b>'}], ['e2', None], 5], 'lists': {'a': 1}, 'bought': [None, {'name': 'T', 'at': 'x'}], 'game': {'xp': 'NaN', 'badges': [1]}, 'photos': [], 'history': 'x', 'theme': 'x"y'})
    bring(n, evil); tap(n, 'Import'); n.wait_for_timeout(100); eq({k: v for k, v in saved(n)['<img src=x onerror=boom()>'].items() if k != 'at'}, {'name': '<img src=x onerror=boom()>', 'done': False}); eq(n.locator('#list img[src=x]').count(), 0)
    # a list from a chat
    g.evaluate('closeSheet()'); g.evaluate('navigator.clipboard.writeText("1. Tomatoes\\n2) 2 kg rice\\n- 7up\\n• 3 pens")'); g.click('#paste'); g.wait_for_timeout(100); tap(g, 'Add them')
    s = saved(g); eq((s['rice']['qty'], s['pens']['qty'], 'Tomatoes' in s, '7up' in s), ('2 kg', '3', True, True))

    # versions agree, updates are noticed, and it opens with no connection
    html, sw = Path(ROOT, 'index.html').read_text(), Path(ROOT, 'sw.js').read_text(); v = re.search(r'name="version" content="(\d+)"', html)[1]
    eq(set(re.findall(r'\?v=(\d+)', html)) | {re.search(r'V = (\d+)', sw)[1]}, {v})
    for f in re.findall(r'([\w-]+\.(?:js|css))\?v=', html): assert f"'{f}'" in sw, f
    n = p.open(); n.context.route('**/?check=*', lambda r: r.fulfill(body=f'<meta name="version" content="{int(v) + 1}">')); assert not n.is_visible('#update')
    n.evaluate('looked = 0; lookForUpdate()'); n.wait_for_selector('#update:visible')
    feed(n, 'Socks'); n.evaluate('navigator.serviceWorker.ready.then(() => 1)'); n.wait_for_timeout(400)
    r = n.evaluate('fetch("reminder.ics?d=BEGIN").then(async r => [r.headers.get("content-type"), await r.text()])') if n.evaluate('!!navigator.serviceWorker.controller') else None
    if r: eq(r, ['text/calendar; charset=utf-8', 'BEGIN'])
    p.srv.shutdown(); p.srv.server_close(); n.unroute_all(); n.reload(wait_until='domcontentloaded'); n.wait_for_timeout(400); eq(names(n), ['Socks']); feed(n, 'Tea'); eq(len(names(n)), 2)
    eq(p.errors, [])
print('moving ok')
