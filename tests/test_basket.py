"""Things to buy that come from Daily Joy, with a pretend server."""
from app import *
CODE = 'abcdefghij2345672345'
item = lambda i, name, **m: [i, {'name': name, 'done': False, 'at': 1, **m}]
with app() as p:
    waiting, asked, broken = [], [], []
    def server(r):
        if r.request.method == 'OPTIONS': return r.fulfill(headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type'})
        q = json.loads(r.request.post_data); asked.append(q)
        if broken: return r.fulfill(status=502, body='oops') if broken.pop() == 502 else r.abort()
        waiting[:] = [b for b in waiting if b['id'] not in q['got']]
        r.fulfill(headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json', body=json.dumps({'batches': waiting}))
    def start(saved):
        g = p.open(saved, permissions=['clipboard-read', 'clipboard-write']); g.context.route('**/basket/take', server); g.wait_for_timeout(1700); return g  # after the first look by itself
    take = lambda g: (g.evaluate('() => { askedAt = 0; return takeBasket(); }'), g.wait_for_timeout(50))

    # not connected: nothing is ever asked
    g = start({'items': [item('m', 'Milk')]}); take(g); eq(asked, [])
    # connecting makes a code once and copies it
    g.click('#menu'); g.locator('#sheet').get_by_text('Daily Joy', exact=True).click(); tap(g, 'Connect'); tap(g, '📋 Copy the code')
    code = g.evaluate('localStorage["munchie-pair"]'); eq(g.evaluate('navigator.clipboard.readText()'), 'BJ1.' + code); assert len(code) == 20 and code.isalnum() and code == code.lower(), code
    tap(g, 'Done'); eq(g.evaluate('pairCode()'), code)

    # a delivery is read like typed things, never doubles what is there, and is confirmed so that the server forgets it
    waiting[:] = [{'id': 'aaaaaaaa1', 'items': ['milk', '2 kg rice tomorrow', '<img src=x>', 5, '']}]
    take(g); s = saved(g); eq(sorted(s), ['<img src=x>', 'Milk', 'rice']); eq(s['rice']['qty'], '2 kg'); assert s['rice']['day']; assert 'Daily Joy sent' in g.inner_text('#says')
    eq(asked[-1], {'code': code, 'got': ['aaaaaaaa1']}); eq(waiting, [])
    # the server gives it again (a slow copy): not added twice
    g.evaluate("discard(items().find((x) => x.name === 'rice'))"); waiting[:] = [{'id': 'aaaaaaaa1', 'items': ['rice']}]; take(g); assert 'rice' not in saved(g)

    # not while typing or while something is open; it comes afterwards
    waiting[:] = [{'id': 'bbbbbbbb2', 'items': ['eggs']}]
    g.fill('#new', 'bre'); take(g); assert 'eggs' not in saved(g); eq(g.input_value('#new'), 'bre'); g.fill('#new', '')
    g.click('#menu'); take(g); assert 'eggs' not in saved(g); tap(g, 'Done'); eq(len(waiting), 1)
    # a broken server or an odd answer changes nothing, and it works again after
    for b in (502, 'cut'): broken.append(b); take(g); assert 'eggs' not in saved(g)
    g.evaluate("() => { const f = fetch; window.fetch = async () => { window.fetch = f; return new Response('[1,{\"batches\":7}]'); }; }"); take(g)
    take(g); assert 'eggs' in saved(g)
    # disconnecting stops asking; undo brings it back
    g.click('#menu'); g.locator('#sheet').get_by_text('Daily Joy', exact=True).click(); tap(g, 'Disconnect'); n = len(asked); g.evaluate('closeSheet()'); take(g); eq(len(asked), n)
    eq(p.errors, [])

    # it asks by itself when the app opens
    waiting[:] = [{'id': 'cccccccc3', 'items': ['jam']}]
    c = p.b.new_context(viewport={'width': 390, 'height': 844}); c.route('**/basket/take', server); c.route('**/fonts.googleapis.com/**', lambda r: r.abort()); g = c.new_page()
    g.goto(p.url + 'cal.html'); g.evaluate(f"localStorage['munchie-pair'] = '{CODE}'; localStorage['munchie-welcome'] = '5'; localStorage['munchie-met'] = '1'; localStorage['munchie-backed'] = '9999999999999'"); g.goto(p.url)
    g.wait_for_function('localStorage["munchie-items"]?.includes("jam")', timeout=6000); g.wait_for_timeout(400); eq(waiting, [])
print('basket ok')
