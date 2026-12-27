"""The app hosted outside claude.ai: list kept in the browser, opens offline."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

root = str(Path(__file__).resolve().parent.parent)
srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    c = b.new_context(viewport={'width': 390, 'height': 760}); g = c.new_page(); errs = []
    g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(f'http://localhost:{srv.server_port}/', wait_until='domcontentloaded'); g.wait_for_timeout(400)
    names = lambda: g.locator('li .tick span').all_inner_texts()
    row = lambda n: g.locator('li', has=g.get_by_text(n, exact=True))
    for t in ['Oat milk', 'Socks', 'Lamp']:
        g.fill('#new', t); g.press('#new', 'Enter'); g.wait_for_timeout(100)
    row('Lamp').locator('.tick').click(); g.wait_for_timeout(100)
    row('Oat milk').locator('.pen').click(); g.click('li form:not([hidden]) button:text("Delete")'); g.wait_for_timeout(100)
    assert not g.is_visible('#status') and g.evaluate("localStorage['munchie-pending']") == '[]'
    g.evaluate('navigator.serviceWorker.ready.then(() => 1)'); g.wait_for_timeout(300)
    g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(300)
    assert names() == ['Socks', 'Lamp'], names()
    srv.shutdown(); srv.server_close()
    g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(500)
    assert names() == ['Socks', 'Lamp'], 'offline'
    g.fill('#new', 'Tea'); g.press('#new', 'Enter'); g.wait_for_timeout(100)
    assert len(names()) == 3 and not errs, errs
    print('ok'); b.close()
