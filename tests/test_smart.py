"""Smart add: a pretend microphone and a pretend AI server."""
import json
from app import *

EARS = '''window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult({ results: [[{ transcript: window.words }]] }); this.onend(); }, 20) } stop() {} abort() {} }'''
item = lambda name='', act='add', **k: {'act': act, 'id': '', 'name': name, 'qty': '', 'price': 0, 'note': '', 'date': '', 'time': '', 'repeat': '', 'priority': 'normal', 'group': 'other', 'month': '', **k}

with app() as p:
    asked, answer = [], {'status': 200, 'items': []}
    def phone(**extra):
        c = p.b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Africa/Cairo', locale='en-US', reduced_motion='reduce')
        c.set_default_timeout(4000); c.add_init_script(EARS)
        c.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        def serve(r):
            if r.request.method == 'POST': asked.append(json.loads(r.request.post_data))
            r.fulfill(status=answer['status'], headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type'}, body=json.dumps({'items': answer['items']}))
        c.route('**/shop', serve)
        g = c.new_page(); g.on('pageerror', lambda e: p.errors.append(str(e)))
        g.goto(p.url + 'cal.html')
        t = now() - DAY
        data = {'welcome': '5', 'backed': '9999999999999', 'items': [['m1', {'name': 'Milk', 'done': False, 'at': t, 'qty': '2', 'note': 'Full fat'}], ['b1', {'name': 'Bread', 'done': False, 'at': t}], ['l1', {'name': 'Lamp', 'done': False, 'at': t}]], **extra}
        g.evaluate('s => { for (const k in s) localStorage["munchie-" + k] = typeof s[k] === "string" ? s[k] : JSON.stringify(s[k]) }', data)
        g.goto(p.url); g.wait_for_timeout(100)
        return g
    def speak(g, words):
        g.evaluate('w => { window.words = w }', words); g.locator('#feed .mic').click(); g.wait_for_timeout(250)

    # the note comes first, once; then the sentence is sorted, shown and saved
    g = phone(); day = g.evaluate('addDays(today(), 3)')
    answer['items'] = [item('Tomatoes', qty='2 kg', date=day, time='18:00', group='food', priority='high'), item('Mystery thing', group='home', repeat='weekly', price=40),
        item('Milk', 'change', id='m1', qty='4', priority=''), item('Bread', 'bought', id='b1'), item('Lamp', 'remove', id='l1'), item('Espresso machine', 'wish', month='2031-03'),
        item('Gone', 'remove', id='nope'), item('Drop me'), 7, item('')]
    g.evaluate('window.words = "tomatoes and more"'); g.locator('#feed .mic').click(); assert not asked, 'nothing is sent before the note'
    tap(g, 'Got it'); g.wait_for_selector('text=Here’s what I heard')
    a = asked[0]; eq(a['text'], 'tomatoes and more'); eq(len(a['code']), 16); eq([o['name'] for o in a['open']], ['Milk', 'Bread', 'Lamp'])
    assert set(a['open'][0]) <= {'id', 'name', 'qty', 'date'}, 'notes stay on the phone'
    eq(g.locator('.smart').count(), 7); eq(len(saved(g)), 3)
    g.get_by_role('button', name='Leave out Drop me').click(); tap(g, 'Do it')
    s = saved(g); t = s['Tomatoes']
    eq((t['qty'], t['day'], t['time'], t['urgent'], t.get('cat')), ('2 kg', day, '18:00', True, None))
    eq((s['Mystery thing']['cat'], s['Mystery thing']['rep'], s['Mystery thing']['price']), ('home', 'd7', 40))
    eq((s['Milk']['qty'], s['Milk']['note'], s['Bread']['done']), ('4', 'Full fat', True)); assert 'Lamp' not in s and 'Drop me' not in s and 'Gone' not in s
    eq((s['Espresso machine']['wish'], s['Espresso machine']['by']), (True, '2031-03')); eq(saved(g, 'removed')[0]['id'], 'l1'); eq(g.input_value('#new'), '')

    # cancel keeps the words; no answer, no server and the limit fall back to them
    answer['items'] = [item('Rice')]; speak(g, 'rice and beans'); tap(g, 'Cancel'); eq(g.input_value('#new'), 'rice, beans'); g.fill('#new', '')
    answer['items'] = []; speak(g, 'hello there'); eq(g.input_value('#new'), 'hello there'); assert not g.locator('#sheet[open]').count(); g.fill('#new', '')
    answer['status'] = 429; speak(g, 'two apples'); eq(g.input_value('#new'), '2 apples'); assert 'used up' in g.inner_text('#toast'); g.fill('#new', '')
    answer['status'] = 503; speak(g, 'plums'); n = len(asked); g.fill('#new', ''); speak(g, 'pears'); eq(len(asked), n); eq(g.input_value('#new'), 'pears')
    # typing never asks the AI
    feed(g, 'figs'); eq(len(asked), n)

    # turned off, from the note and from the menu
    g = phone(); n = len(asked); g.evaluate('window.words = "kiwi"'); g.locator('#feed .mic').click(); tap(g, 'Turn it off'); g.wait_for_timeout(150); eq((len(asked), g.input_value('#new')), (n, 'kiwi'))
    g.click('#menu'); b = g.locator('#sheet .opt', has_text='Smart add'); assert 'Off' in b.inner_text(); b.click(); assert 'On' in b.inner_text()
    eq(p.errors, [])
print('smart ok')
