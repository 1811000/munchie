"""The right picture for a thing, while typing and in the list."""
from app import *
WANT = '''🥛 milk, Oat milk, لبن, زبادي | 🥚 eggs, بيض | 🍞 bread, brown bread | 🍚 rice, رز, basmati rice | 🍅 tomatoes, طماطم, الطماطم | 🍗 chicken breast, فراخ | 🧀 cheese, جبنة رومي, الجبنة
🍬 diet sugar, سكر | 🥜 peanut butter | 🧈 butter | 🍨 ice cream | 🍵 green tea, شاي | ☕ coffee, قهوة, coffee machine | 💧 water, مية | 🫒 olive oil | 🍠 sweet potatoes | 🥔 potatoes, بطاطس | 🍫 milk chocolate, nutella | 🍓 strawberries
🧴 shampoo, شامبو, body lotion | 🧻 toilet paper, tissues, مناديل | 🧼 dish soap, detergent, مسحوق غسيل | 🪥 toothpaste, معجون سنان | 🗑️ trash bags | 💊 vitamins | 👶 diapers | 🐱 cat food, cat litter
🎧 headphones, سماعات | 🔌 phone charger, شاحن | 📱 phone case | 💡 lamp, لمبة | 👟 running shoes, جزمة | 🧦 socks | 📚 book | 🎁 gift for mom | 🔋 batteries | 👕 t-shirt | 🪑 chair | 🍳 rice cooker'''
with app() as p:
    g = p.open({'items': [['a', {'name': 'Milk', 'done': False, 'at': now(), 'urgent': True}], ['b', {'name': 'Zorp', 'done': False, 'at': now(), 'cat': 'home'}], ['c', {'name': 'Blarg', 'done': False, 'at': now()}]], 'history': [['zorp', {'name': 'Zorp', 'n': 1, 'cat': 'home'}]]})
    look = {n: e for part in WANT.replace('\n', ' | ').split(' | ') for e, names in [part.split(' ', 1)] for n in names.split(', ')}
    got = g.evaluate('(l) => l.map(picture)', list(look)); eq([(n, e, w) for (n, w), e in zip(look.items(), got) if e != w], [])
    eq(g.evaluate('["", "xyz", "constructor", "__proto__", "!!!", "for", "ال"].map(picture)'), [''] * 7)
    # in the list: its own picture, else that of its group; urgent keeps the flame on top
    badge = lambda n: row(g, n).locator('.badge').inner_text()
    eq((badge('Milk'), badge('Zorp'), badge('Blarg')), ('🥛', '🏠', '🧺')); assert '🔥' in row(g, 'Milk').locator('.badge').evaluate('(e) => getComputedStyle(e, "::after").content'); eq(row(g, 'Zorp').locator('.badge').evaluate('(e) => getComputedStyle(e, "::after").content'), 'none')
    # while typing: the last thing typed, in both boxes, gone when there is none
    peek = g.locator('#feed .peek'); assert not peek.is_visible()
    for text, want in (('mil', '🧺'), ('milk', '🥛'), ('eggs x12 tomorrow at 6pm', '🥚'), ('milk, bread', '🍞'), ('milk,', ''), ('عايزة لبن بكرة', '🥛'), ('zorp', '🏠'), ('zorp thing', '🧺'), ('', '')):
        g.fill('#new', text); eq((text, peek.inner_text() if peek.is_visible() else ''), (text, want))
    g.fill('#new', 'bread'); eq(g.locator('#sticky .peek i').text_content(), '🍞'); g.press('#new', 'Enter'); assert not peek.is_visible(); eq(badge('bread'), '🍞')
    # your own photo wins
    g.evaluate('''async () => { await photos.put('p1', 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='); patch(get('a'), { photo: 'p1' }); }''')
    g.fill('#new', 'milk'); g.wait_for_selector('#feed .peek img'); assert row(g, 'Milk').locator('.pic img').is_visible()
    # tapping the photo or the emoji opens the item, not a big picture
    g.fill('#new', '')
    for n, spot in (('Milk', '.pic'), ('Zorp', '.badge')): row(g, n).locator(spot).click(); eq(g.input_value('#e-name'), n); tap(g, 'Cancel')
    g.fill('#new', 'tea'); g.wait_for_timeout(50); eq(peek.inner_text(), '🍵')
    # going shopping: the same pictures, big, straight away
    g.fill('#new', ''); g.click('#shop'); tile = lambda n: g.locator('#sheet .tile', has=g.get_by_text(n, exact=True))
    eq((tile('bread').locator('.shot').inner_text(), tile('Blarg').locator('.shot').inner_text(), tile('Milk').locator('.shot img').count()), ('🍞', '🧺', 1)); eq(g.locator('#sheet .pops').count(), 4)
    eq(tile('Milk').locator('button').count(), 1)  # tapping a photo takes the item, nothing else
    tile('bread').locator('.take').click(); assert saved(g)['bread']['done']; eq(g.locator('#sheet .pops').count(), 0); eq(tile('Milk').locator('.shot img').count(), 1); tap(g, 'Close')
    # a photo that is gone leaves the emoji
    g.evaluate("patch(get('b'), { photo: 'gone' })"); g.click('#trip-on'); g.wait_for_timeout(100); eq(tile('Zorp').locator('.shot').inner_text(), '🏠')
    eq(p.errors, [])
print('pictures ok')
