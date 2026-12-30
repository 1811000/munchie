"""A new version comes by itself when the app opens, and never in the middle of something."""
import re
from app import *

HTML = Path(ROOT, 'index.html').read_text(); V = int(re.search(r'name="version" content="(\d+)"', HTML)[1])
NEW = HTML.replace(f'name="version" content="{V}"', f'name="version" content="{V + 1}"')
version = lambda g: int(g.evaluate('VERSION'))

with app() as p:
    def phone(saved=None, live=False, stuck=False, path=''):
        """live: the new version is online from the start; stuck: the check sees it but the page stays old"""
        c = p.b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, timezone_id='Africa/Cairo', locale='en-US', reduced_motion='reduce', service_workers='block')
        c.set_default_timeout(5000); c.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        g = c.new_page(); g.on('pageerror', lambda e: p.errors.append(str(e))); g.net = {'live': live, 'loads': 0}
        g.goto(p.url + 'cal.html')
        g.evaluate('s => { for (const k in s) localStorage["munchie-" + k] = s[k] }', {'welcome': '5', 'met': '1', 'backed': '9999999999999', **(saved or {})})
        def page(r):
            if 'check=' in r.request.url: r.fulfill(body=NEW if g.net['live'] else HTML, content_type='text/html'); return
            g.net['loads'] += 1
            r.fulfill(body=NEW if g.net['live'] and not stuck and g.net['loads'] > 1 else HTML, content_type='text/html')
        c.route(re.compile(re.escape(p.url) + r'(\?.*)?$'), page)
        g.goto(p.url + path, wait_until='domcontentloaded')
        return g
    back = lambda g: g.evaluate('looked = 0; document.dispatchEvent(new Event("visibilitychange"))')
    updated = lambda g: g.wait_for_function(f'typeof VERSION !== "undefined" && VERSION === "{V + 1}"')
    bar = '#update'

    # opened with a new version online: it comes by itself, once, and says so
    g = phone(live=True); updated(g); g.wait_for_selector('#toast:visible'); assert 'up to date' in g.inner_text('#toast')
    g.wait_for_timeout(2000); eq((g.net['loads'], g.is_visible(bar), g.evaluate('localStorage["munchie-renewed"] ?? null')), (2, False, None))

    # nothing new: nothing happens
    g = phone(); g.wait_for_timeout(1000); eq((g.net['loads'], g.is_visible(bar)), (1, False))
    # the list stays, and coming back to the app is an opening too
    feed(g, 'Socks'); g.wait_for_timeout(5000); g.evaluate('document.activeElement.blur(); $("toast").hidden = true'); g.net['live'] = True; back(g); updated(g); eq(names(g), ['Socks'])

    # half typed: the bar asks, the words stay, and after they are gone the new version comes on the next opening
    g = phone(); g.wait_for_timeout(300); g.fill('#new', 'half ty'); g.net['live'] = True; back(g); g.wait_for_selector('#update:visible')
    eq((version(g), g.net['loads'], g.input_value('#new')), (V, 1, 'half ty')); g.click('#update button'); updated(g); eq(g.input_value('#new'), 'half ty')

    # an open window, and in the middle of using the app
    g = phone(); g.wait_for_timeout(300); g.evaluate('menuSheet()'); g.net['live'] = True; back(g); g.wait_for_selector('#update:visible', state='attached'); g.wait_for_timeout(3500); eq((version(g), g.net['loads']), (V, 1))
    g = phone(); g.wait_for_timeout(300); g.net['live'] = True; g.evaluate('looked = 0; openedAt = Date.now() - 20000; lookForUpdate()'); g.wait_for_selector('#update:visible'); eq(g.net['loads'], 1)
    # known already, back again a moment later: no need to ask the internet twice
    g.evaluate('document.dispatchEvent(new Event("visibilitychange"))'); updated(g)

    # the new version is announced but doesn't arrive: one try, then the bar
    g = phone(live=True, stuck=True); g.wait_for_selector('#update:visible'); g.wait_for_timeout(2500); eq((version(g), g.net['loads']), (V, 2))
    # an old transfer link is finished first
    g = phone(live=True, path='#import=MU2.x'); g.wait_for_timeout(1500); eq(g.net['loads'], 1)
    eq(p.errors, [])
print('update ok')
