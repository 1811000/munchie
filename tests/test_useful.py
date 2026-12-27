"""Favorites, groups, "Still want it?" and backup, starting from a list saved by the first version."""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGE = 'file://' + str(Path(__file__).resolve().parent.parent / 'index.html')
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
now = int(time.time() * 1000); day = 86400000
OLD = [['a1', {'name': 'Oat milk', 'done': False, 'at': now - 2 * day}], ['a2', {'name': 'Desk fan', 'done': False, 'at': now - 30 * day}],
       ['a3', {'name': 'Shampoo', 'done': True, 'at': now - 3 * day}], ['a4', {'name': 'Tent', 'done': False, 'at': now - 40 * day, 'asked': now - 2 * day}]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    c = b.new_context(viewport={'width': 390, 'height': 760}, accept_downloads=True); g = c.new_page(); errs = []
    g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(PAGE, wait_until='domcontentloaded')
    g.evaluate("d => { localStorage.clear(); localStorage.setItem('munchie-items', d) }", json.dumps(OLD))
    load = lambda: (g.reload(wait_until='domcontentloaded'), g.wait_for_timeout(200))
    shot = lambda n: SHOTS and g.screenshot(path=f'{SHOTS}/{n}.png')
    names = lambda: g.locator('li .tick span').all_inner_texts()
    lines = lambda: [x.strip() for x in g.locator('li').all_inner_texts()]
    chips = lambda: g.locator('#quick button').all_inner_texts()
    row = lambda n: g.locator('li', has=g.get_by_text(n, exact=True))
    def add(t): g.fill('#new', t); g.press('#new', 'Enter'); g.wait_for_timeout(60)
    load()
    # the old list survives, sorted into groups
    assert lines() == ['Groceries', 'Oat milk', 'Online orders', 'Desk fan', 'Everything else', 'Tent', 'Got it', 'Shampoo'], lines()
    # still want it: the oldest item not already asked about; one question a day
    assert 'Desk fan' in g.inner_text('#ask') and '4 weeks' in g.inner_text('#ask'); shot('ask')
    g.click('#ask-drop'); assert 'Desk fan' not in names() and not g.is_visible('#ask')
    g.click('#toast button'); assert 'Desk fan' in names() and not g.is_visible('#ask')
    g.evaluate("localStorage.removeItem('munchie-asked')"); load()
    g.click('#ask-keep'); g.evaluate("localStorage.removeItem('munchie-asked')"); load()
    assert not g.is_visible('#ask') and 'Desk fan' in names()
    # favorites: bought once and fed again counts as often; a chip re-adds with one tap
    assert chips() == []
    add('shampoo'); assert names().count('shampoo') == 1 and 'Shampoo' not in names()
    row('shampoo').locator('.tick').click(); assert chips() == ['shampoo'], chips()
    g.click('#quick button'); assert chips() == [] and lines()[2:4] == ['Pharmacy', 'shampoo'], lines()
    row('Oat milk').locator('.pen').click(); g.click('form:not([hidden]) .fav'); g.click('li form:not([hidden]) button:text("Save")')
    row('Oat milk').locator('.tick').click(); assert chips() == ['Oat milk']
    g.fill('#new', 'sham'); assert chips() == []
    g.fill('#new', 'oa'); assert chips() == ['Oat milk']; g.fill('#new', '')
    # moving an item to another group sticks, also when it is fed again
    row('Tent').locator('.pen').click(); g.select_option('li form:not([hidden]) select', 'web'); shot('edit'); g.click('li form:not([hidden]) button:text("Save")')
    assert 'Everything else' not in lines()
    row('Tent').locator('.pen').click(); g.click('li form:not([hidden]) button:text("Delete")'); add('tent'); assert 'Everything else' not in lines()
    for n, g_ in {'Phone charger': 'Online orders', 'Batteries': 'Home', 'ice cream': 'Groceries', 'face cream': 'Pharmacy', 'لبن': 'Groceries', 'العيش البلدي': 'Groceries', 'شاحن موبايل': 'Online orders', 'Tomatoes': 'Groceries', 'coffee machine': 'Online orders', 'constructor': 'Everything else'}.items():
        add(n); l = lines(); i = l.index(n)
        assert next(x for x in reversed(l[:i]) if x in ('Groceries', 'Pharmacy', 'Home', 'Online orders', 'Everything else')) == g_, (n, l)
    g.wait_for_timeout(600); g.evaluate("document.getElementById('scroll').scrollTop=0"); shot('groups')
    # sorting can be turned off
    g.click('#more'); shot('menu'); g.uncheck('#sort'); assert not g.locator('li.head').count(); g.check('#sort')
    # backup and restore
    with g.expect_download() as d: g.click('#save')
    f = d.value.path(); before = sorted(names()); saved = json.loads(Path(f).read_text()); assert len(saved['items']) == len(before)
    g.set_input_files('#file', f); g.wait_for_timeout(100); assert 'already here' in g.inner_text('#menu-note') and sorted(names()) == before
    g.evaluate('localStorage.clear()'); load(); assert names() == []
    g.click('#more'); g.set_input_files('#file', f); g.wait_for_timeout(100); assert sorted(names()) == before, g.inner_text('#menu-note')
    for bad in ['nope', '{}', '{"app":"munchie","items":[["../x",{"name":"y"}],["ok",{"name":5}],null]}']:
        g.set_input_files('#file', {'name': 'x.json', 'mimeType': 'application/json', 'buffer': bad.encode()}); g.wait_for_timeout(50); assert sorted(names()) == before
    g.click('#close'); load(); assert sorted(names()) == before and chips() == ['Oat milk'], chips()
    g.set_viewport_size({'width': 340, 'height': 600}); assert g.evaluate('document.documentElement.scrollWidth') <= 340
    assert not errs, errs
    print('ok'); b.close()
