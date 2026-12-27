"""Real finger movements: pulling sheets down and swiping rows."""
from app import *
with app() as p:
    g = p.open({'items': [['a', {'name': 'Milk', 'done': False, 'at': now()}], ['b', {'name': 'Eggs', 'done': False, 'at': now()}]]}, is_mobile=True)
    c = g.context.new_cdp_session(g)
    def drag(x, y, dx, dy, ms=25, lift=True, steps=12, clock=None):  # clock: seconds between the steps as the phone sees them, however slow this computer is
        at, T = [time.time()], lambda: {} if clock is None else {'timestamp': at.__setitem__(0, at[0] + clock) or at[0]}
        t = lambda kind, pts: c.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts, **T()})
        t('touchStart', [{'x': x, 'y': y}])
        for i in range(1, steps + 1): t('touchMove', [{'x': x + dx * i / steps, 'y': y + dy * i / steps}]); g.wait_for_timeout(ms)
        if lift: t('touchEnd', [])
        g.wait_for_timeout(250)
    is_open = lambda: g.evaluate('document.getElementById("sheet").open')
    edit = lambda: (g.evaluate('closeSheet()'), g.wait_for_timeout(50), row(g, 'Milk').locator('.name').click(), g.wait_for_timeout(350))
    middle = lambda sel: (lambda b: (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2))(g.locator(sel).first.bounding_box())

    # from the handle, the title, a text box and a button, slowly and with a flick
    for sel in ('#sheet .grab', '#sheet h2', '#sheet input', '#sheet .seg button'):
        edit(); x, y = middle(sel); drag(x, y, 4, 160); assert not is_open(), 'pull from ' + sel
    edit(); x, y = middle('#sheet h2'); drag(x, y, 0, 80, 0, steps=3, clock=.02); assert not is_open(), 'flick'
    # a short pull goes back, and does not press what is under the finger
    edit(); x, y = middle('#sheet .seg button'); before = g.locator('#sheet [aria-pressed=true]').all_inner_texts()
    drag(x, y, 0, 40, 40); assert is_open(); eq(g.evaluate('document.getElementById("sheet").style.transform'), ''); eq(g.locator('#sheet [aria-pressed=true]').all_inner_texts(), before)
    # it follows the finger
    drag(x, y, 0, 80, 5, lift=False); assert '80px' in g.evaluate('document.getElementById("sheet").style.transform'); c.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []}); g.wait_for_timeout(250); assert is_open()
    # scrolling up and down inside does not close it
    g.set_viewport_size({'width': 390, 'height': 600}); edit(); drag(200, 450, 0, -300, 8); top = g.evaluate('document.getElementById("sheet").scrollTop'); assert top > 50, top
    drag(200, 300, 0, 40, 8); assert is_open(); assert g.evaluate('document.getElementById("sheet").scrollTop') < top
    g.set_viewport_size({'width': 390, 'height': 844})
    # sideways does nothing
    edit(); drag(300, 500, -200, 5, 5); assert is_open()
    # what was typed is kept
    g.fill('#sheet input', 'Oat milk'); x, y = middle('#sheet h2'); drag(x, y, 0, 200); assert not is_open(); assert 'Oat milk' in saved(g)

    # rows: left deletes (with undo), right is need it now; a short pull or the tick does not delete
    x, y = middle('#list .item:has-text("Eggs") .name'); drag(x + 60, y, -60, 4, 30); assert 'Eggs' in saved(g)
    drag(x + 60, y, -200, 4, 8); assert 'Eggs' not in saved(g); assert 'Deleted Eggs' in g.inner_text('#toast'); g.locator('#toast button').click(); assert not saved(g)['Eggs']['done']
    g.locator('#list .item:has-text("Eggs") .tick').click(); assert saved(g)['Eggs']['done']
    x, y = middle('#list .item:has-text("Oat milk") .name'); drag(x, y, 200, 4, 8); assert saved(g)['Oat milk']['urgent']
    # press and hold selects nothing, on any page or sheet; typing boxes still do, and paste works
    g = p.open({'items': [['a', {'name': 'Milk', 'done': False, 'at': now()}]]}, is_mobile=True); c = g.context.new_cdp_session(g)
    wrong = '''() => [...document.body.querySelectorAll('*')].filter((e) => !e.closest('svg') && getComputedStyle(e).userSelect !== (e.matches('input, textarea') ? 'text' : 'none')).map((e) => e.outerHTML.slice(0, 80))'''
    for v in ('list', 'plan', 'wish', 'me'): g.click(f'[data-v={v}]'); eq(g.evaluate(wrong), [])
    g.click('[data-v=list]')
    for sel in ('#says', '#title', '#list .name', '#spark'):
        x, y = middle(sel); drag(x, y, 0, 0, 0, lift=False, steps=1); g.wait_for_timeout(800); c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); eq(g.evaluate('String(getSelection())'), ''); g.evaluate('closeSheet()')
    g.fill('#new', 'oat milk'); g.evaluate("$('new').select()"); eq(g.evaluate("$('new').selectionEnd - $('new').selectionStart"), 8); g.fill('#new', ''); g.evaluate('importSheet()'); eq(g.evaluate(wrong), [])
    # with motion the row glides out first, also a bought one
    g = p.open({'items': [['a', {'name': 'Milk', 'done': False, 'at': now()}], ['b', {'name': 'Eggs', 'done': True, 'at': now()}]], 'fold': 'off'}, is_mobile=True, reduced_motion='no-preference'); c = g.context.new_cdp_session(g); g.wait_for_timeout(1300)
    for n in ('Milk', 'Eggs'): x, y = middle(f'#list .item:has-text("{n}") .name'); drag(x + 60, y, -200, 4, 8); g.wait_for_timeout(250); assert n not in saved(g), n
    eq(p.errors, [])
print('touch ok')
