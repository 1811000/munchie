"""The microphone that tells Arabic from English: a pretend voice (a tone, then silence) and a pretend server."""
import base64, json, struct
from app import *

MIC = '''window.talk = 1; navigator.mediaDevices.getUserMedia = async () => {
  if (window.refuse) throw new DOMException('no', 'NotAllowedError');
  const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination();
  g.gain.value = 0; g.gain.setValueAtTime(0.3, c.currentTime + 0.3); g.gain.setValueAtTime(0, c.currentTime + 0.3 + window.talk);
  o.connect(g).connect(d); o.start(); await c.resume(); return window.heardOn = d.stream; };
window.SpeechRecognition = class { start() { window.phoneEars = this.lang; setTimeout(() => { this.onresult({ results: [[{ transcript: 'plums' }]] }); this.onend(); }, 20) } stop() {} abort() {} }'''

with app() as p:
    heard, asked, answer = [], [], {'status': 200, 'text': 'لبن'}
    def phone(**extra):
        c = p.b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Africa/Cairo', locale='en-US', reduced_motion='reduce')
        c.set_default_timeout(4000); c.add_init_script(MIC)
        c.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        head = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type'}
        def hear(r):
            if r.request.method == 'POST': heard.append(json.loads(r.request.post_data))
            r.fulfill(status=answer['status'], headers=head, body=json.dumps({'text': answer['text'], 'language': 'ar'}))
        def shop(r):
            if r.request.method == 'POST': asked.append(json.loads(r.request.post_data)['text'])
            r.fulfill(status=200, headers=head, body=json.dumps({'items': [{'act': 'add', 'name': 'Milk'}]}))
        c.route('**/hear', hear); c.route('**/shop', shop)
        g = c.new_page(); g.on('pageerror', lambda e: p.errors.append(str(e)))
        g.goto(p.url + 'cal.html')
        g.evaluate('s => { for (const k in s) localStorage["munchie-" + k] = s[k] }', {'welcome': '5', 'met': '1', 'backed': '9999999999999', 'smartnote': '2', 'smart': 'on', **extra})
        g.goto(p.url); g.wait_for_timeout(100)
        return g
    mic = '#feed .mic'

    # the note comes back once because the recording itself is sent now; the old language choice no longer decides
    g = phone(smartnote='1', tongue='ar-EG'); g.click(mic); assert 'Arabic from English' in g.inner_text('#sheet'); tap(g, 'Got it')
    assert g.get_attribute(mic, 'aria-pressed') == 'true'
    g.wait_for_selector('.smart', timeout=9000); eq((len(heard), asked, g.evaluate('window.phoneEars')), (1, ['لبن'], None))
    w = base64.b64decode(heard[0]['audio']); eq((w[:4], struct.unpack('<HHI', w[20:28]), len(heard[0]['code'])), (b'RIFF', (1, 1, 16000), 16))
    seconds = (len(w) - 44) / 32000; assert 2.4 < seconds < 5, seconds
    v = struct.unpack(f'<{(len(w) - 44) // 2}h', w[44:]); assert 8000 < max(v) < 11000, max(v)
    assert g.evaluate('heardOn.getTracks().every((t) => t.readyState === "ended")'), 'the microphone is let go'
    eq(g.get_attribute(mic, 'aria-pressed'), 'false'); tap(g, 'Add it'); assert 'Milk' in saved(g); eq(g.input_value('#new'), '')

    # a second tap finishes at once, and typed words that were waiting stay
    g.evaluate('window.talk = 60'); g.fill('#new', 'half typed'); g.click(mic); g.wait_for_timeout(1200); g.click(mic); g.wait_for_selector('.smart'); eq(len(heard), 2)
    tap(g, 'Cancel'); eq(g.input_value('#new'), 'half typed'); g.fill('#new', '')
    # adding something by hand in the meantime lets go of the microphone
    g.click(mic); g.wait_for_timeout(600); feed(g, 'figs'); g.wait_for_timeout(300); eq((len(heard), g.get_attribute(mic, 'aria-pressed')), (2, 'false')); assert 'figs' in saved(g)
    # nothing understood; then the server fails and the phone's own voice typing takes over
    answer['text'] = ''; g.evaluate('window.talk = 60'); g.click(mic); g.wait_for_timeout(1000); g.click(mic); g.wait_for_timeout(300); assert not g.locator('.smart').count(); eq(len(heard), 3)
    answer['status'] = 502; g.click(mic); g.wait_for_timeout(1000); g.click(mic); g.wait_for_timeout(300); assert 'once more' in g.inner_text('body'); eq(len(heard), 4)
    g.click(mic); g.wait_for_selector('.smart'); eq((len(heard), g.evaluate('window.phoneEars')), (4, 'ar-EG')); tap(g, 'Cancel')

    # Smart add turned off uses the phone's own voice typing
    for extra, lang in (({'smart': 'off', 'voice': 'ar-EG'}, 'ar-EG'), ({'smart': 'off'}, 'en-US')):
        g = phone(**extra); g.click(mic); g.wait_for_selector('.smart'); eq((len(heard), g.evaluate('window.phoneEars')), (4, lang))
    # a chosen language goes along, and the sound is back to normal after a chime and after listening
    answer.update(status=200, text='milk'); g = phone(voice='en-US'); g.evaluate('''() => { Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true }); chime(); }''')
    eq(g.evaluate('navigator.audioSession.type'), 'playback'); g.click(mic); eq(g.evaluate('navigator.audioSession.type'), 'play-and-record'); g.wait_for_timeout(1000); g.click(mic); g.wait_for_selector('.smart')
    eq((len(heard), heard.pop()['language'], g.evaluate('navigator.audioSession.type')), (5, 'en', 'auto')); tap(g, 'Cancel')
    # several times in a row
    for _ in range(4): g.evaluate('window.talk = 60'); g.click(mic); g.wait_for_timeout(700); g.click(mic); g.wait_for_selector('.smart'); tap(g, 'Cancel')
    eq(len(heard), 8); del heard[4:]
    # nothing opens by itself while it listens
    g.evaluate('window.talk = 60; localStorage.removeItem("munchie-met")'); g.click(mic); g.evaluate('prompts()'); assert not g.locator('#sheet[open]').count(); g.evaluate('stopEars(); localStorage["munchie-met"] = 1')
    # silence sends nothing, and neither does a microphone that isn't allowed
    g = phone(); g.evaluate('window.refuse = true'); g.click(mic); g.wait_for_timeout(200); assert 'can’t listen here' in g.inner_text('body')
    g.evaluate('window.refuse = false; window.talk = 0'); g.click(mic); g.wait_for_timeout(9500); eq((g.get_attribute(mic, 'aria-pressed'), len(heard)), ('false', 4))
    eq(p.errors, [])
print('hear ok')
