// A microphone that works out by itself whether you speak Arabic or English. The phone's own voice typing has to be
// told the language first, and on iOS 27 it often hears nothing after the first time (WebKit bug 321436), so this records the sentence and the Smart add server turns it into words.
// It has the same shape as the browser's SpeechRecognition, so list.js can use either one.
const HEAR_SERVER = 'https://dailyjoy-push.asser1811.workers.dev/hear', RATE = 16000;
const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.AudioContext);
let hearDown = false; // the server couldn't listen; the phone's own voice typing helps out until the app opens again
class Recorder {
  async start() {
    this.close = () => soundMode('auto');
    try {
      forMic('play-and-record');
      const sound = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      this.close = () => { sound.getTracks().forEach((t) => t.stop()); soundMode('auto'); };
      if (this.over) return this.close();
      const ctx = new AudioContext(), tap = ctx.createScriptProcessor(4096, 1, 1), parts = [], step = 4096 / ctx.sampleRate;
      this.close = () => { clearTimeout(this.timer); tap.onaudioprocess = null; sound.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); soundMode('auto'); };
      this.take = () => wav(parts, ctx.sampleRate);
      this.timer = setTimeout(() => { if (!parts.length) this.fail('busy'); }, 3000);
      let floor = 0.01, loud = 0, silent = 0, time = 0;
      tap.onaudioprocess = (e) => {
        const now = e.inputBuffer.getChannelData(0), level = Math.sqrt(now.reduce((a, v) => a + v * v, 0) / now.length);
        parts.push(now.slice());
        time += step;
        // Speech is clearly louder than the quietest moments of the room
        if (level > Math.max(0.012, floor * 3)) { loud += step; silent = 0; } else silent += step;
        floor = Math.min(floor * 1.01, Math.max(level, 0.001));
        this.spoke = loud > 0.2;
        if ((this.spoke && silent > 1.8) || (!this.spoke && time > 8) || time > 30) this.stop();
      };
      ctx.createMediaStreamSource(sound).connect(tap);
      tap.connect(ctx.destination);
      await ctx.resume();
    } catch (e) { this.fail(e.name === 'NotAllowedError' ? 'not-allowed' : 'busy'); }
  }
  fail(why) { if (this.over) return; this.over = true; this.close?.(); if (why === 'busy') hearDown = true; this.onerror?.({ error: why }); this.onend?.(); }
  abort() { this.over = true; this.close?.(); this.wait?.abort(); }
  async stop() {
    if (this.over || this.wait) return;
    this.wait = new AbortController();
    this.close?.();
    if (!this.spoke) { this.over = true; this.onend(); return; }
    this.onsend?.();
    const timer = setTimeout(() => this.wait.abort(), 20000);
    try {
      const r = await fetch(HEAR_SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: this.wait.signal, body: JSON.stringify({ audio: this.take(), code: smartCode(), language: (store.get('voice') || '').slice(0, 2) }) });
      if (!r.ok) throw r;
      const words = tidy(String((await r.json()).text || ''));
      if (this.over) return;
      this.over = true;
      if (words) this.onresult({ results: [[{ transcript: words }]] });
      this.onend();
    } catch { this.fail('busy'); } finally { clearTimeout(timer); }
  }
}
// Makes a small 16 kHz WAV file of the recording, in base64
function wav(parts, rate) {
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0)), by = rate / RATE;
  parts.reduce((at, p) => { all.set(p, at); return at + p.length; }, 0);
  const n = Math.floor(all.length / by), out = new DataView(new ArrayBuffer(44 + n * 2)), word = (at, s) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); word(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); word(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const from = Math.floor(i * by), to = Math.max(from + 1, Math.floor((i + 1) * by));
    let sum = 0;
    for (let j = from; j < to; j++) sum += all[j];
    out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (to - from))) * 32767, true);
  }
  const bytes = new Uint8Array(out.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
