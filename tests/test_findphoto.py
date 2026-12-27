"""Find a photo: a pretend search server."""
import json
from app import *

with app() as p:
    asked, answer = [], {'status': 200, 'photos': []}
    g = p.open({'items': [['m1', {'name': 'Milk', 'done': False, 'at': now()}], ['b1', {'name': 'Bread', 'done': False, 'at': now()}]]})
    def serve(r):
        if r.request.method == 'POST': asked.append(json.loads(r.request.post_data))
        r.fulfill(status=answer['status'], headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type'}, body=json.dumps({'photos': answer['photos']}))
    g.context.route('**/photo', serve)
    pic = lambda color: g.evaluate('c => { const x = document.createElement("canvas"); x.width = 120; x.height = 200; const y = x.getContext("2d"); y.fillStyle = c; y.fillRect(0, 0, 120, 200); return x.toDataURL("image/png") }', color)
    answer['photos'] = [{'src': pic(c), 'title': c + ' <b>pack</b>'} for c in ['red', 'green', 'blue', 'gold', 'pink', 'teal', 'gray']] + [{'src': 'https://example.com/a.jpg', 'title': 'no'}, 7]
    edit = lambda name: (row(g, name).locator('.name').click(), g.wait_for_timeout(100))

    # one tap searches for the item's name; six are shown, and only pictures sent as data
    edit('Milk'); assert not asked, 'nothing is sent before the tap'
    g.locator('#sheet').get_by_role('button', name='🖼️ Find a photo').first.click()
    g.wait_for_selector('.found button'); eq(g.locator('.found button').count(), 6)
    eq((asked[0]['q'], len(asked[0]['code']), sorted(asked[0])), ('Milk', 16, ['code', 'q']))
    # other words search again
    g.fill('#e-find', 'لبن جهينة'); g.press('#e-find', 'Enter'); g.wait_for_timeout(150); eq(asked[-1]['q'], 'لبن جهينة'); assert g.locator('#sheet').evaluate('d => d.open')
    # the tapped one becomes the photo, saved as a JPEG, and shows in the list
    g.locator('.found button').nth(1).click(); g.wait_for_selector('#sheet img.photo'); assert g.locator('.finder').is_hidden()
    assert 'photo' not in saved(g)['Milk'], 'saved only with Save'
    tap(g, 'Save'); g.wait_for_timeout(150)
    i = saved(g)['Milk']['photo']; url = g.evaluate('i => photos.get(i)', i); assert url.startswith('data:image/jpeg;base64,')
    assert row(g, 'Milk').locator('.pic').is_visible(); assert saved(g, 'history')
    # Cancel keeps things as they were; every problem is said in words
    edit('Bread'); g.locator('#sheet').get_by_role('button', name='🖼️ Find a photo').first.click(); g.locator('.found button').first.click(); g.wait_for_selector('#sheet img.photo'); tap(g, 'Cancel'); assert 'photo' not in saved(g)['Bread']
    for status, words in [(429, 'enough photo searches'), (402, 'month'), (503, 'set up'), (502, 'didn’t work')]:
        answer['status'] = status; edit('Bread'); g.locator('#sheet').get_by_role('button', name='🖼️ Find a photo').first.click(); g.wait_for_timeout(200)
        assert words in g.inner_text('.finder'), g.inner_text('.finder'); tap(g, 'Cancel')
    answer.update(status=200, photos=[]); edit('Bread'); g.locator('#sheet').get_by_role('button', name='🖼️ Find a photo').first.click(); g.wait_for_timeout(200); assert 'Nothing found' in g.inner_text('.finder')
    eq(p.errors, [])
print('find photo: ok')
