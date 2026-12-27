"""Recently removed, the update bar and voice adding."""
import functools, http.server, json, os, shutil, sys, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

src = Path(__file__).resolve().parent.parent
site = tempfile.mkdtemp()
for f in ['index.html', 'sw.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png']: shutil.copy(src / f, site)
srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory=site))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
EARS = """window.webkitSpeechRecognition = class { start() { window.ear = this } stop() { this.onend() } abort() { this.onend() }
  hear(t) { this.onresult({ results: [[{ transcript: t }]] }) } fail(e) { this.onerror({ error: e }); this.onend() } }; delete window.SpeechRecognition;"""
now = int(time.time() * 1000)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    c = b.new_context(viewport={'width': 390, 'height': 760}); c.add_init_script(EARS)
    g = c.new_page(); g.set_default_timeout(5000); errs = []
    g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(f'http://localhost:{srv.server_port}/', wait_until='domcontentloaded'); g.wait_for_timeout(300)
    shot = lambda n: SHOTS and g.screenshot(path=f'{SHOTS}/{n}.png')
    names = lambda: g.locator('li .name').all_inner_texts()
    says = lambda: g.inner_text('#says')
    row = lambda n: g.locator('li', has=g.get_by_text(n, exact=True))

    # voice fills the field for checking; feeding adds everything
    g.click('#mic'); assert 'listening' in says(); shot('mic')
    g.evaluate("ear.hear('two milk and batteries and then ice cream.')"); assert g.input_value('#new') == '2 milk, batteries, ice cream'
    g.click('#mic'); assert 'Tap Feed' in says(); g.click('.big:text("Feed")'); assert sorted(names()) == ['batteries', 'ice cream', 'milk'] and '×2' in row('milk').inner_text()
    g.fill('#new', 'soap'); g.click('#mic'); g.evaluate("ear.hear('عيش')"); assert g.input_value('#new') == 'soap, عيش'
    g.click('.big:text("Feed")'); assert len(names()) == 5 and g.get_attribute('#mic', 'aria-pressed') == 'false' and 'Tap Feed' not in says()
    g.click('#mic'); g.evaluate("ear.fail('service-not-allowed')"); assert 'keyboard' in says()
    g.click('#mic'); g.evaluate("ear.fail('no-speech')"); assert 'catch' in says()
    g.click('#more'); g.select_option('#tongue', 'ar-EG'); g.click('#close'); g.click('#mic'); assert g.evaluate('ear.lang') == 'ar-EG'; g.click('#mic')

    # recently removed: restore, undo, 30-day limit, delete for good
    kill = lambda n: (row(n).locator('.pen').click(), g.click('#e-del'))
    kill('milk'); g.click('#toast button'); g.click('#more'); g.click('#bin-open'); assert not g.locator('#binned .line').count(); g.click('#bin-close')
    kill('milk'); kill('soap'); g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(300); assert len(names()) == 3
    g.click('#more'); g.click('#bin-open'); assert 'soap · 30 days left' in g.inner_text('#binned'); shot('bin')
    g.click('#binned button >> nth=1'); assert g.locator('#binned .line').count() == 1; g.click('#bin-close'); assert '×2' in row('milk').inner_text()
    g.evaluate("d => { const l = JSON.parse(localStorage['munchie-removed']); l.push({ id: 'old1', at: d, item: { name: 'Old', done: false, at: d } }); localStorage['munchie-removed'] = JSON.stringify(l) }", now - 31 * 86400000)
    g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(300); g.click('#more'); g.click('#bin-open'); assert 'Old' not in g.inner_text('#binned') and 'soap' in g.inner_text('#binned')
    g.click('#bin-empty'); assert g.locator('#binned .line').count() == 1; g.click('#bin-empty'); assert not g.locator('#binned .line').count(); g.click('#bin-close')

    # update bar: shown only when a higher version is online; Update loads it and keeps the list
    assert not g.is_visible('#update'); g.evaluate('navigator.serviceWorker.ready.then(() => 1)')
    f = Path(site) / 'index.html'; old = g.get_attribute('meta[name=version]', 'content')
    f.write_text(f.read_text().replace(f'name="version" content="{old}"', 'name="version" content="999"')); before = names()
    g.evaluate("() => { const t = Date.now; Date.now = () => t() + 120000; document.dispatchEvent(new Event('visibilitychange')) }"); g.wait_for_selector('#update:not([hidden])'); shot('update')
    g.click('#update button'); g.wait_for_timeout(700); assert g.evaluate("document.querySelector('meta[name=version]').content") == '999' and not g.is_visible('#update') and names() == before
    g.set_viewport_size({'width': 340, 'height': 600}); assert g.evaluate('document.documentElement.scrollWidth') <= 340
    assert not errs, errs
    print('ok'); b.close()
