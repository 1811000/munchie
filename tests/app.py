"""Shared by the tests: serves the app and opens it on a phone-sized page."""
import functools, http.server, json, os, sys, threading, time
from contextlib import contextmanager
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = str(Path(__file__).resolve().parent.parent)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

DAY = 86400000
now = lambda: int(time.time() * 1000)

@contextmanager
def app():
    srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        yield Phone(b, srv)
        b.close()
    srv.shutdown()

class Phone:
    def __init__(self, browser, srv):
        self.b, self.srv, self.url, self.errors = browser, srv, f'http://localhost:{srv.server_port}/', []

    def open(self, saved=None, at=None, path='', **ctx):
        """A new phone. saved: localStorage to start with, at: the time on its clock."""
        c = self.b.new_context(**{'viewport': {'width': 390, 'height': 844}, 'has_touch': True, 'timezone_id': 'Africa/Cairo', 'locale': 'en-US', 'reduced_motion': 'reduce', **ctx})
        c.set_default_timeout(4000)
        c.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        g = c.new_page()
        g.on('pageerror', lambda e: self.errors.append(str(e)))
        if at: g.clock.install(time=at)
        saved = {'welcome': '5', 'met': '1', 'backed': '9999999999999', **(saved or {})}
        g.goto(self.url + 'cal.html')
        g.evaluate('s => { for (const k in s) if (s[k] !== null) localStorage["munchie-" + k] = typeof s[k] === "string" ? s[k] : JSON.stringify(s[k]) }', saved)
        g.goto(self.url + path, wait_until='domcontentloaded')
        g.wait_for_timeout(100)
        return g

def feed(g, text):
    g.fill('#new', text); g.press('#new', 'Enter'); g.wait_for_timeout(50)

def saved(g, key='items'):
    v = json.loads(g.evaluate('k => localStorage["munchie-" + k] || "null"', key))
    return {d['name']: d for _, d in v} if key == 'items' else v

def row(g, name): return g.locator('#list .item', has=g.get_by_text(name, exact=True))
def names(g): return g.locator('#list .name').all_inner_texts()
def tap(g, text, within='#sheet'): g.locator(within).get_by_role('button', name=text, exact=True).click(); g.wait_for_timeout(50)
def eq(a, b): assert a == b, f'{a!r} is not {b!r}'
