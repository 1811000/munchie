"""The animal with the basket: what is in the basket, choosing an animal, growing up, moving, and the street in the shopping view."""
from app import *

item = lambda k, n, **m: [k, {'name': n, 'done': False, 'at': now() - 5000, **m}]
things = lambda g, at='#pet': g.locator(at + ' .p-thing').all_text_contents()[::-1]
move = {'reduced_motion': 'no-preference'}
with app() as p:
    # the first time after the update: the animals introduce themselves once, and nothing else changes
    g = p.open({'met': None, 'items': [item('a', 'Milk')], 'wear': 'party', 'game': {'xp': 160}}); g.wait_for_timeout(1300)
    assert 'Meet your new' in g.inner_text('#sheet'); g.click('#sheet [data-animal="🦊"]'); assert g.get_attribute('#sheet [data-animal="🦊"]', 'aria-pressed') == 'true'
    tap(g, 'Let’s go!'); eq(g.inner_text('#bar [data-v=me]').split()[-1], 'Fox'); eq(names(g), ['Milk']); eq(g.evaluate('store.get("animal")'), '🦊')
    assert 'Lv 3' in g.inner_text('#level'); eq(g.evaluate('wear()'), 'party')
    g.reload(); g.wait_for_timeout(1400); assert not g.locator('#sheet').is_visible(), 'only once'

    # the basket holds what is on the list, the newest nine at most, and empties with it
    eq(things(g), ['🥛']); feed(g, 'eggs, bread'); eq(set(things(g)), {'🥛', '🥚', '🍞'})
    feed(g, 'a1, a2, a3, a4, a5, a6, a7, a8'); eq(len(things(g)), 9)
    g.evaluate('for (const x of here()) discard(x)'); g.wait_for_timeout(100); eq(things(g), []); assert 'My basket is empty' in g.inner_text('#empty')

    # its page: every animal, tickling, outfits; an unknown animal or outfit falls back
    g.click('[data-v=me]'); eq(g.locator('#v-me [data-animal]').count(), 8); assert 'Your fox' in g.inner_text('#v-me')
    for k in g.evaluate('Object.keys(ANIMALS)'): g.click(f'#v-me [data-animal="{k}"]'); eq(g.evaluate('animal()'), k)
    for w in g.evaluate('WEAR.map((w) => w.id)'): assert g.evaluate('w => [1, 3, 6, 10].every((level) => Object.keys(ANIMALS).every((kind) => !/undefined|NaN/.test(pal({ kind, level, wear: w, items: ["🥛"] }))))', w)
    g.click('#me-pal')
    g = p.open({'animal': 'constructor', 'items': [item('a', 'Milk')]}); eq(g.evaluate('animal()'), '🐰'); eq(things(g), ['🥛'])

    g.click('#menu'); g.locator('#sheet').get_by_role('button', name='Basket sounds').click(); eq(g.evaluate('store.get("sound")'), 'on')

    # with motion: what is added flies in, and every move ends
    g = p.open({'items': [item('a', 'Milk')]}, **move); g.wait_for_timeout(1300); feed(g, 'eggs'); eq(g.locator('.fly').count(), 1); eq(len(things(g)), 2)
    g.wait_for_function("document.querySelector('#stage.do-catch')"); g.wait_for_timeout(900); eq(g.locator('.fly').count(), 0); assert 'do-' not in g.get_attribute('#stage', 'class')
    eq(g.evaluate("[...$('pet').querySelectorAll('.p-thing')].map((t) => t.style.opacity).join('')"), '')
    feed(g, 'jam'); feed(g, 'tea'); feed(g, 'rice'); g.wait_for_timeout(1500); eq(g.locator('.fly').count(), 0); eq(g.evaluate("[...$('pet').querySelectorAll('.p-thing')].filter((t) => t.style.opacity === '0').length"), 0)
    g.evaluate('setDone(here().find((x) => x.name === "Milk"), true)'); assert 'do-cheer' in g.get_attribute('#stage', 'class')

    # the shopping view: the basket starts empty, fills, and the street goes by to the till
    for ctx in ({}, move):
        g = p.open({'items': [item('a', 'Milk'), item('b', 'Eggs'), item('c', 'Bread')], 'game': {'xp': 60}}, **ctx); g.wait_for_timeout(1300 if ctx else 0); g.click('#shop'); eq(things(g, '.walker'), [])
        for n, i in enumerate('abc'): g.click(f'.take[data-id="{i}"]'); g.wait_for_timeout(750 if ctx else 60); eq(len(things(g, '.walker')), n + 1)
        if ctx: assert 'do-dance' in g.get_attribute('.walker', 'class')
        g.wait_for_timeout(1200); end = g.evaluate("(() => { const a = document.querySelector('.street').getBoundingClientRect(), b = document.querySelector('.street > svg').getBoundingClientRect(); return Math.abs(a.right - b.right) })()"); assert end < 2, end
        g.wait_for_selector('.basket'); g.evaluate("$('toast').hidden = true"); g.click('.basket [data-id="a"]'); g.wait_for_timeout(100); eq(len(things(g, '.walker')), 2); tap(g, 'Finish')

    # the animal travels in the backup, but never replaces one chosen here
    code = p.open({'animal': '🐼', 'items': [item('a', 'Milk')]}).evaluate('makeCode()')
    for mine, then in ((None, '🐼'), ('🐥', '🐥')):
        g = p.open({'animal': mine}); g.evaluate('c => takeText(c)', code); g.wait_for_timeout(200); g.locator('#sheet .btn.go').click(); g.wait_for_timeout(200); eq(g.evaluate('animal()'), then)
    eq(p.errors, [])
print('friend ok')
