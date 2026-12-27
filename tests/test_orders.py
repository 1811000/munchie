"""Finding things in online stores, and orders that are on the way."""
from app import *
import datetime
AT = datetime.datetime(2026, 12, 29, 9, 0)  # a Tuesday
D = lambda n: (AT + datetime.timedelta(days=n)).strftime('%Y-%m-%d')
item = lambda i, name, **m: [i, {'name': name, 'done': False, 'at': int(AT.timestamp() * 1000) - 1000, **m}]
AMAZON, JUMIA, TALABAT = {'name': 'Amazon.eg', 'url': 'https://www.amazon.eg/s?k={q}'}, {'name': 'Jumia', 'url': 'https://www.jumia.com.eg/catalog/?q={q}'}, {'name': 'Talabat', 'url': 'https://www.talabat.com/egypt'}
STORES = [AMAZON, JUMIA, {**TALABAT, 'sells': ''}]  # here Talabat sells everything
with app() as p:
    g = p.open({'items': [item('a', 'Headphones', cat='web', price=900), item('b', 'Milk'), item('c', 'شاي أحمد', cat='web')], 'stores': STORES}, at=AT, permissions=['clipboard-read', 'clipboard-write'])
    g.context.route(lambda u: 'localhost' not in u, lambda r: r.fulfill(body='store', content_type='text/html'))

    # an online thing has a search in the favorite store on its row; others do not
    link = row(g, 'Headphones').locator('.link')
    eq(link.get_attribute('href'), 'https://www.amazon.eg/s?k=Headphones'); assert not row(g, 'Milk').locator('.link').is_visible()
    with g.context.expect_page() as other: link.click()
    eq(other.value.url, 'https://www.amazon.eg/s?k=Headphones'); other.value.close(); g.clock.run_for(600)

    # back in the app the stores are there, with the order form one tap away
    links = g.locator('#sheet a.opt'); eq(links.count(), 3); eq(links.nth(1).get_attribute('href'), 'https://www.jumia.com.eg/catalog/?q=Headphones')
    with g.context.expect_page() as other: links.nth(2).click()
    eq(other.value.url, 'https://www.talabat.com/egypt'); other.value.close()
    g.bring_to_front(); eq(g.evaluate('navigator.clipboard.readText()'), 'Headphones')
    tap(g, '📦 I ordered it'); eq(g.locator('#sheet [aria-pressed=true]').first.inner_text(), 'Talabat')
    tap(g, 'Jumia'); tap(g, 'In 3 days'); tap(g, 'Save')
    x = saved(g)['Headphones']; eq((x['shop'], x['ordered'], x['due']), ('Jumia', D(0), D(3)))
    assert 'On the way' in g.inner_text('#list') and 'Jumia · comes' in row(g, 'Headphones').inner_text()
    eq(g.inner_text('#sub'), '2 to get · 1 on the way')

    # never ordered twice
    feed(g, 'headphones'); assert 'Already ordered' in g.inner_text('#says'); eq(len(saved(g)), 3); assert not saved(g)['Headphones']['done']

    # it arrives: bought, and no longer an order; undo brings the order back
    row(g, 'Headphones').locator('.tick').click(); x = saved(g)['Headphones']; assert x['done'] and 'ordered' not in x and 'due' not in x, x
    eq(saved(g, 'bought')[-1]['name'], 'Headphones')
    g.click('#toast button'); eq(saved(g)['Headphones']['ordered'], D(0))

    # changing it and taking it back
    row(g, 'Headphones').locator('.name').click(); tap(g, 'Change'); g.fill('#o-day', D(9)); tap(g, 'Save'); eq(saved(g)['Headphones']['due'], D(9))
    row(g, 'Headphones').locator('.name').click(); tap(g, 'Not ordered'); x = saved(g)['Headphones']; assert 'ordered' not in x and not x['done']

    # telling it
    feed(g, 'I ordered the milk from Jumia'); eq(g.locator('#sheet [aria-pressed=true]').first.inner_text(), 'Jumia'); tap(g, 'Tomorrow'); tap(g, 'Save'); eq(saved(g)['Milk']['due'], D(1))
    feed(g, 'I ordered a desk lamp'); tap(g, 'Save'); eq(saved(g)['desk lamp']['ordered'], D(0)); assert 'due' not in saved(g)['desk lamp']
    feed(g, 'طلبت شاي أحمد من نون'); tap(g, 'Cancel')

    # Arabic names go into the address safely, and stores can be changed
    row(g, 'شاي أحمد').locator('.name').click(); tap(g, '🔎 Find it online'); tap(g, 'Choose stores')
    g.locator('#sheet').get_by_role('button', name='Jumia, make it your favorite').click(); tap(g, 'Remove Talabat'); g.fill('#st-new', 'not a site'); tap(g, 'Add'); eq(len(saved(g, 'stores')), 2)
    g.fill('#st-new', 'www.ikea.com/eg/en/'); tap(g, 'Add'); tap(g, 'Done')
    eq([s['name'] for s in saved(g, 'stores')], ['Jumia', 'Amazon.eg', 'ikea.com/eg/en'])
    href = links.nth(0).get_attribute('href'); assert 'jumia.com' in href and '%D8%B4' in href
    assert 'site%3Aikea.com%2Feg%2Fen%20%D8%B4' in links.nth(2).get_attribute('href')
    eq(links.nth(0).get_attribute('rel'), 'noopener noreferrer'); tap(g, 'Close')

    # late, on the plan, and reminders keep quiet about it
    g = p.open({'items': [item('a', 'Shoes', ordered=D(-5), due=D(-1), shop='Jumia', day=D(-3)), item('b', 'Bag', ordered=D(-1), due=D(0)), item('c', 'Bread')]}, at=AT)
    assert 'should be here by now' in row(g, 'Shoes').inner_text()
    eq(g.evaluate('[overdue().length, items().filter(onWay).length]'), [0, 2])
    g.get_by_role('button', name='Plan', exact=True).click(); g.wait_for_timeout(50); t = g.inner_text('#v-plan'); assert 'Shoes' in t and 'Bag' in t and 'Orders on the way' in t, t

    # a wish that gets ordered becomes a thing on the list; damaged stores fall back
    g = p.open({'items': [item('w', 'Camera', wish=True)], 'stores': '[{"name":"x","url":"javascript:alert(1)"}]'}, at=AT)
    eq(g.evaluate('stores.map((s) => s.name)'), ['Amazon.eg', 'Talabat'])
    g.evaluate('orderSheet(get("w"))'); tap(g, 'Save'); x = saved(g)['Camera']; assert x['ordered'] and not x.get('wish'), x
    # groceries only show Talabat, the rest only Amazon; a wrong guess is put right with one tap
    g = p.open({'items': [item('a', 'Rice'), item('b', 'Lamp'), item('c', 'لبن'), item('d', 'Zorp'), item('e', 'Rice cooker')]}, at=AT)
    shown = lambda i: (g.evaluate('(i) => findSheet(get(i))', i), g.locator('#sheet a.opt b').all_inner_texts())[1]
    eq([shown(i) for i in 'abcde'], [['Talabat'], ['Amazon.eg'], ['Talabat'], ['Amazon.eg'], ['Amazon.eg']])
    shown('d'); tap(g, 'Find it on Talabat instead'); eq(g.locator('#sheet a.opt b').all_inner_texts(), ['Talabat']); eq(saved(g)['Zorp']['cat'], 'food')
    tap(g, 'Find it on Amazon.eg instead'); eq(g.locator('#sheet a.opt b').all_inner_texts(), ['Amazon.eg'])
    talabat = 'shampoo|toothpaste|diapers|tissues|perfume|detergent|dish soap|toilet paper|paper towels|trash bags|sponge|glass cleaner|Persil|شامبو|مسحوق غسيل|مناديل|كلور|صابون مواعين|لبن'.split('|')
    amazon = 'lamp|pan|chair|towel|vacuum cleaner|batteries|headphones|phone case|rice cooker|desk|book|لمبة|حلة|سماعات|شاحن'.split('|')
    where = lambda n: g.evaluate('(n) => storesFor({ name: n }).map((s) => s.name).join()', n)
    eq([n for n in talabat if where(n) != 'Talabat'], []); eq([n for n in amazon if where(n) != 'Amazon.eg'], [])
    shown('a'); tap(g, '📦 I ordered it'); eq(g.locator('#sheet [aria-pressed=true]').first.inner_text(), 'Talabat'); tap(g, 'Cancel')
    g.evaluate('storesSheet(get("a"))'); tap(g, 'Amazon.eg sells 🛍️ Other things, change'); tap(g, 'Done'); eq(g.locator('#sheet a.opt b').all_inner_texts(), ['Amazon.eg', 'Talabat'])
    # Noon came with version 8 and is gone, also where the stores were saved
    g = p.open({'items': [item('a', 'Rice', shop='Noon', ordered=D(0))], 'stores': [{'name': 'Noon', 'url': 'https://www.noon.com/egypt-en/search/?q={q}'}, TALABAT, AMAZON]}, at=AT)
    eq(g.evaluate('stores.map((s) => s.name)'), ['Talabat', 'Amazon.eg']); g.evaluate('storesSheet()'); assert 'Noon' not in g.inner_text('#sheet')
    # on an iPhone, Talabat opens its app in place, with the name copied
    g = p.open({'items': [item('a', 'Rice', cat='web')], 'stores': [{'name': 'Talabat', 'url': 'https://www.talabat.com/egypt'}]}, at=AT, permissions=['clipboard-read', 'clipboard-write'], user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')
    link = row(g, 'Rice').locator('.link'); eq((link.get_attribute('href'), link.get_attribute('target')), ('talabat://', None)); link.click(); g.clock.run_for(600)
    eq(g.evaluate('navigator.clipboard.readText()'), 'Rice'); a = g.locator('#sheet a.opt').first; eq((a.get_attribute('href'), a.get_attribute('target')), ('talabat://', None))
    eq(p.errors, [])
print('orders ok')
