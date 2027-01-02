"""A list saved by the previous version keeps loading, and the everyday things work."""
from app import *
OLD = {
    'welcome': None,
    'items': [['a1', {'name': 'Oat milk', 'done': False, 'at': now() - DAY, 'qty': '2', 'price': 65}], ['a2', {'name': 'Shampoo', 'done': False, 'at': now() - 2 * DAY, 'note': 'Curly', 'cat': 'web'}],
              ['a3', {'name': 'Charger', 'done': False, 'at': now() - 3 * DAY, 'urgent': True, 'link': 'https://example.com/c', 'photo': 'pic1'}], ['a4', {'name': 'Eggs', 'done': True, 'at': now() - 5 * DAY}],
              ['b1', {'name': 'Scarf', 'done': False, 'at': now() - 30 * DAY, 'list': 'gifts1'}], ['c1', {'name': 'Gone', 'done': False, 'at': now()}]],
    'pending': [['p1', {'name': 'Bananas', 'done': False, 'at': now()}], ['c1', None]],
    'history': [['oat milk', {'name': 'Oat milk', 'n': 3}], ['pasta', {'name': 'Pasta', 'n': 2}], ['tea', {'name': 'Tea', 'n': 1, 'price': 40}]],
    'lists': [{'id': 'main', 'name': 'My list'}, {'id': 'gifts1', 'name': 'Gifts'}],
    'bought': [{'id': 'z', 'name': 'Eggs', 'at': now() - 9 * DAY, 'cost': 50}] * 6,
    'removed': [{'id': 'r1', 'at': now() - DAY, 'item': {'name': 'Lamp', 'done': False, 'at': now() - DAY}}],
}
with app() as p:
    g = p.open(OLD)
    eq(sorted(saved(g)), ['Bananas', 'Charger', 'Oat milk', 'Scarf', 'Shampoo'])  # the eggs, bought days ago, are only in the bought history now
    for _, d in OLD['items'][:5]:
        if not d['done']: eq(saved(g)[d['name']], d)
    eq(saved(g, 'pending'), [])
    eq(saved(g, 'game')['xp'], 60)
    # the welcome comes once, asks for a name, and says the list is safe
    g.wait_for_selector('#t-name'); assert g.get_by_text('Your list is safe').is_visible()
    g.fill('#t-name', 'Habiba'); g.press('#t-name', 'Enter')
    for _ in range(3): tap(g, 'Next')
    tap(g, 'Let’s go!')
    assert 'Habiba' in g.inner_text('#says') or 'Zzz' in g.inner_text('#says')
    eq(names(g), ['Charger', 'Bananas', 'Oat milk', 'Shampoo'])

    # feeding: several at once, details, something already there, prices remembered
    feed(g, 'tea, 3 lamps, oat milk x4, some thing <b>x</b>')
    s = saved(g); eq((s['Tea']['price'], s['lamps']['qty'], s['Oat milk']['qty']), (40, '3', '4')); assert 'some thing <b>x</b>' in names(g)
    eq(len([1 for n in names(g) if n == 'Oat milk']), 1)
    feed(g, 'I bought the tea'); assert saved(g)['Tea']['done']
    # undo takes back the tick and the line in the history
    n = len(saved(g, 'bought')); g.click('#toast button'); assert not saved(g)['Tea']['done']; eq(len(saved(g, 'bought')), n - 1)
    # ticking pays once
    xp = saved(g, 'game')['xp']; row(g, 'Tea').locator('.tick').click(); row(g, 'Tea').locator('.tick').click(); row(g, 'Tea').locator('.tick').click()
    eq(saved(g, 'game')['xp'], xp)
    eq(len([b for b in saved(g, 'bought') if b['name'] == 'Tea']), 1)
    # chips under the box; near the weekend, its chip is the same day as another and is left out
    g.fill('#new', 'Rope'); g.locator('#c-day').get_by_text('Tomorrow').click(); eq(g.locator('#extras button, #extras label').count(), g.evaluate('5 - [today(), addDays(today(), 1)].includes(weekendDay())')); g.press('#new', 'Enter')
    r = saved(g)['Rope']; assert r['day'], r
    feed(g, 'Plain'); assert 'day' not in saved(g)['Plain'], 'chips reset after use'
    # quick add
    g.locator('#quick').get_by_text('Pasta').click(); assert 'Pasta' in saved(g)

    # swipes
    def swipe(name, dx):
        g.evaluate('''([n, dx]) => { const c = [...document.querySelectorAll('#list .item')].find((l) => l.querySelector('.name').textContent === n).querySelector('.row');
          c.setPointerCapture = () => {}; const e = (t, x) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: 9, pointerType: 'touch', isPrimary: true, bubbles: true }));
          e('pointerdown', 200); for (let i = 1; i < 9; i++) e('pointermove', 200 + dx * i / 8); e('pointerup', 200 + dx) }''', [name, dx])
    swipe('Pasta', 140); assert saved(g)['Pasta']['urgent']
    swipe('Pasta', -140); assert 'Pasta' not in saved(g); g.locator('#toast button').click(); row(g, 'Pasta').locator('.tick').click(); assert saved(g)['Pasta']['done']
    swipe('Plain', -30); assert not saved(g)['Plain']['done'], 'a short swipe does nothing'

    # editing keeps what it doesn't show, and says what's wrong
    row(g, 'Charger').locator('.body').click()
    g.fill('#e-price', 'abc'); tap(g, 'Save'); assert 'number' in g.inner_text('.err')
    g.fill('#e-price', '1,250.5'); g.fill('#e-link', 'javascript:alert(1)'); tap(g, 'Save'); assert 'link' in g.inner_text('.err')
    g.fill('#e-link', 'example.com/c2'); tap(g, 'Save')
    c = saved(g)['Charger']; eq((c['price'], c['link'], c['photo'], c['urgent']), (1250.5, 'https://example.com/c2', 'pic1', True))
    row(g, 'Shampoo').locator('.body').click(); tap(g, 'Cancel'); eq(saved(g)['Shampoo'], OLD['items'][1][1])
    # only what matters is there; what an item already uses stays within reach, and a checklist from before is in the note
    steps = [{'t': 'cable', 'd': False}, {'t': 'plug', 'd': True}]
    n = p.open({'items': [['a', {'name': 'Milk', 'done': False, 'at': now()}], ['b', {'name': 'Tent', 'done': False, 'at': now(), 'note': 'Green', 'steps': steps, 'nag': True, 'low': True, 'link': 'https://example.com/'}]], 'history': [['tent', {'name': 'Tent', 'n': 1, 'fav': True}]], 'removed': [{'id': 'r', 'at': now(), 'item': {'name': 'Lamp', 'done': False, 'at': now(), 'steps': steps}}]})
    row(n, 'Milk').locator('.body').click(); text = n.inner_text('#sheet'); assert not [w for w in ('Checklist', 'Link', 'Favorite', 'Keep reminding', 'pattern', 'wishes', 'No rush', 'More options') if w in text], text
    eq(n.locator('#sheet [id^=e-]:visible').evaluate_all('l => l.map((e) => e.id)'), ['e-name', 'e-qty', 'e-price', 'e-day', 'e-rep', 'e-group', 'e-note']); assert not n.evaluate('$("sheet").scrollHeight > $("sheet").clientHeight + 1'), 'fits without scrolling'; tap(n, 'Cancel')
    row(n, 'Tent').locator('.body').click(); eq(n.input_value('#e-note'), 'Green\ncable, plug ✓'); eq(n.input_value('#e-link'), 'https://example.com/'); tap(n, '⭐ Favorite'); tap(n, '🔔 Keep reminding'); tap(n, '🌿 No rush'); tap(n, 'Save')
    t = saved(n)['Tent']; eq((t['note'], 'steps' in t, 'nag' in t, 'low' in t), ('Green\ncable, plug ✓', False, False, False)); eq(n.evaluate('removed[0].item.note'), 'cable, plug ✓')
    row(n, 'Milk').locator('.body').click(); n.fill('#e-day', '2030-05-01'); n.fill('#e-time', '18:30'); n.select_option('#e-rep', 'd7'); tap(n, '🔥 Need it now'); tap(n, 'Save'); m = saved(n)['Milk']; eq((m['day'], m['time'], m['rep'], m['urgent']), ('2030-05-01', '18:30', 'd7', True))
    row(n, 'Milk').locator('.body').click(); assert '6:30' in n.inner_text('#sheet'); tap(n, 'Any day'); tap(n, 'Save'); m = saved(n)['Milk']; assert 'day' not in m and 'time' not in m
    # tapping outside saves, with Undo
    row(g, 'Shampoo').locator('.body').click(); g.fill('#e-qty', '6'); g.mouse.click(200, 15); g.wait_for_timeout(50); eq(saved(g)['Shampoo']['qty'], '6'); g.click('#toast button'); eq(saved(g)['Shampoo'], OLD['items'][1][1])
    # photo
    row(g, 'Shampoo').locator('.body').click()
    g.set_input_files('#snap', ROOT + '/icon-180.png'); g.wait_for_selector('#sheet .photo'); tap(g, 'Save'); g.wait_for_selector('.pic img[src^=data]')
    # delete, undo, bin
    row(g, 'Plain').locator('.body').click(); tap(g, 'Delete'); assert 'Plain' not in saved(g)
    g.click('#toast button'); assert 'Plain' in saved(g); eq(len(saved(g, 'removed')), 1)
    g.click('#menu'); g.locator('#sheet').get_by_text('Recently removed').click(); g.get_by_role('button', name='Restore Lamp').click(); assert 'Lamp' in saved(g)
    tap(g, 'Done')
    # lists
    g.click('#title'); g.locator('#sheet .opt b', has_text='Gifts').click(); eq(names(g), ['Scarf'])
    g.click('#title'); g.get_by_role('button', name='Rename or delete Gifts').click(); tap(g, 'Delete this list'); assert 'list' not in saved(g)['Scarf']; tap(g, 'Done')
    eq(g.inner_text('#title'), 'My list')
    # filter, clear
    g.locator('#filters').get_by_text('Bought').click(); done = names(g); assert 'Pasta' in done and 'Lamp' not in done
    g.click('#clear'); assert not any(n in saved(g) for n in done); g.click('#toast button'); assert all(n in saved(g) for n in done)
    # the page behind a sheet stays still
    g.evaluate('scrollTo(0, 200)'); y = g.evaluate('scrollY'); g.evaluate('menuSheet()')
    assert g.evaluate('''() => { const t = (type, y) => { const e = new TouchEvent(type, { bubbles: true, cancelable: true, touches: [new Touch({ identifier: 1, target: document.querySelector('#sheet h2'), clientX: 50, clientY: y })] }); document.querySelector('#sheet h2').dispatchEvent(e); return e.defaultPrevented }; t('touchstart', 200); return t('touchmove', 260) }'''), 'pulling down at the top of a sheet must not move the page'
    eq(g.evaluate('scrollY'), y); tap(g, 'Done')
    before = saved(g); g.reload(); g.wait_for_timeout(200); eq(saved(g), before)

    # emptying a list
    g = p.open({'items': []}); feed(g, 'a1, b1, c1')
    for n in ['a1', 'b1', 'c1']: row(g, n).locator('.tick').click()
    g.wait_for_selector('#party[open]'); s = saved(g, 'game'); eq((s['cleared'], s['xp'], s['total']), (1, 55, 3))
    while g.locator('#party[open]').count(): g.locator('#party button').last.click(); g.wait_for_timeout(350)
    g.click('[data-v=me]'); g.locator('#v-me button', has_text='Party hat').click(); eq(g.evaluate('localStorage["munchie-wear"]'), 'party')
    assert 'adge' not in g.inner_text('#v-me') and 'Weekly' not in g.inner_text('#v-me')
    # no room to save: say so
    g.click('[data-v=list]'); g.evaluate('Storage.prototype.setItem = () => { throw 1 }; 0'); feed(g, 'zzz'); assert g.is_visible('#status')
    # an open sheet scrolls up and down only, even when something in it is too wide (as iPhone's date boxes can be)
    g = p.open({'items': [['m1', {'name': 'Milk', 'done': False, 'at': now()}]]}, viewport={'width': 390, 'height': 600}); g.locator('#list .name').first.click()
    g.add_style_tag(content='#e-day { min-width: 600px !important }'); g.locator('#sheet h2').hover(); g.mouse.wheel(0, 200); g.wait_for_timeout(150); assert g.evaluate('document.getElementById("sheet").scrollTop') > 0
    g.mouse.wheel(300, 0); g.wait_for_timeout(150); eq(g.evaluate('document.getElementById("sheet").scrollLeft'), 0)
    eq(p.errors, [])
print('list ok')
