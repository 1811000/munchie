import os
from pathlib import Path
from playwright.sync_api import sync_playwright
PAGE=str(Path(__file__).resolve().parent.parent/'index.html')

# Stand-in for the claude.ai database, kept in sessionStorage so it survives a reload.
FAKE="""
window.__fail=false;const K='fakedb';const rd=()=>JSON.parse(sessionStorage.getItem(K)||'{}');let cb;
const snap=()=>({metadata:{fromCache:false},docs:Object.entries(rd()).map(([id,d])=>({id,data:()=>Object.freeze(d)}))});
const wr=f=>new Promise((r,j)=>setTimeout(()=>{if(window.__fail)return j(Error('x'));const o=rd();f(o);sessionStorage.setItem(K,JSON.stringify(o));r();cb&&cb(snap())},30));
window.claude={use:async()=>({collection:()=>({doc:id=>({set:d=>wr(o=>o[id]=d),delete:()=>wr(o=>delete o[id])}),onSnapshot:f=>{cb=f;setTimeout(()=>f(snap()),50)}})})};
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None); c=b.new_context(viewport={'width':390,'height':760},has_touch=True); c.add_init_script(FAKE)
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto('file://'+PAGE+'',wait_until='domcontentloaded'); g.wait_for_timeout(300)
    names=lambda:g.locator('li .tick span').all_inner_texts()
    assert 'Nothing in here' in g.inner_text('#note'); pass
    row=lambda n:g.locator('li',has=g.get_by_text(n,exact=True))
    def add(t): g.fill('#new',t); g.press('#new','Enter'); g.wait_for_timeout(120)
    for t in ['Oat milk','Socks','Birthday candles','<b>x</b> & a really long thought about something to order online']: add(t)
    assert len(names())==4 and any(n.startswith('<b>x') for n in names()),names()
    add('socks'); assert len(names())==4 and 'Already' in g.inner_text('#says')
    row('Socks').locator('.tick').click(); g.wait_for_timeout(120); assert names()[-1]=='Socks'
    row('Birthday candles').locator('.pen').click(); g.fill('li form:not([hidden]) input','Party candles'); pass; g.press('li form:not([hidden]) input','Enter'); g.wait_for_timeout(120); assert 'Party candles' in names() and 'Birthday candles' not in names()
    g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(300); assert len(names())==4; print(names())
    row('Oat milk').locator('.pen').click(); g.click('li form:not([hidden]) button:text("Delete")'); g.wait_for_timeout(120); assert len(names())==3
    g.click('#toast button'); g.wait_for_timeout(120); assert len(names())==4
    g.click('#clear'); g.wait_for_timeout(120); assert len(names())==3
    g.evaluate('window.__fail=true'); add('Lamp'); assert g.is_visible('#status'); pass
    g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(400); assert 'Lamp' in names() and 'Lamp' in g.evaluate("sessionStorage.fakedb") and not g.is_visible('#status')
    g.fill('#new','Tea'); g.wait_for_timeout(200); pass
    g.set_viewport_size({'width':340,'height':560}); assert g.evaluate('document.documentElement.scrollWidth')<=340; pass
    assert not errs,errs
    print('ok'); b.close()
