// Turns "2 kg rice every week, eggs x12 tomorrow at 6pm, mug 150 egp" into items. Arabic words and digits work too.
const tidy = (s) => s.trim().replace(/\s+/g, ' ');
const keyOf = (name) => name.toLowerCase();
const latin = (s) => s.replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x660).replace(/\u066b/g, '.');

// Days are 'YYYY-MM-DD' in local time
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
const today = () => dayKey(new Date());
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
const isDay = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && k < '2200' && dayKey(fromKey(k)) === k;
const isTime = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

// A repeat is 'd7' (every 7 days) or 'm1' (every month)
const isRep = (r) => typeof r === 'string' && /^(d([1-9]|[1-9]\d|[12]\d\d)|m([1-9]|1[0-2]))$/.test(r);
const REPEATS = [['', 'Never'], ['d1', 'Daily'], ['d7', 'Weekly'], ['d14', 'Every 2 weeks'], ['m1', 'Monthly']];
const repText = (r) => {
  const n = +r.slice(1), known = REPEATS.find(([v]) => v === r);
  if (known) return known[1];
  return r[0] === 'm' ? 'Every ' + n + ' months' : n % 7 ? 'Every ' + n + ' days' : 'Every ' + n / 7 + ' weeks';
};
function addMonths(k, n, day = fromKey(k).getDate()) { // day: the date to aim for, so the 31st stays the 31st after February
  const d = fromKey(k);
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return dayKey(d);
}
// The next time after today; a planned day keeps its rhythm ("every Friday" stays Friday)
function nextTime(rep, from, date) {
  const n = +rep.slice(1), now = today();
  if (rep[0] === 'd') {
    if (from > now) return addDays(from, n);
    return addDays(from, (Math.floor(daysBetween(from, now) / n) + 1) * n);
  }
  for (let i = 1; ; i++) { const k = addMonths(from, n * i, date); if (k > now || i > 1200) return k; }
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEKDAYS_AR = ['الأحد|الاحد|الحد', 'الاثنين|الإثنين|الاتنين', 'الثلاثاء|التلات', 'الأربعاء|الاربعاء|الاربع', 'الخميس', 'الجمعة|الجمعه', 'السبت'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WD = WEEKDAYS.join('|'), WDA = WEEKDAYS_AR.join('|');
const MO = MONTHS.map((m) => m + '|' + m.slice(0, 3)).join('|') + '|sept';
const monthOf = (s) => MONTHS.findIndex((m) => m.startsWith(s.toLowerCase().slice(0, 3)));
const coming = (wd) => addDays(today(), (wd - new Date().getDay() + 7) % 7);
const weekdayOf = (s) => { const i = WEEKDAYS.indexOf(s.toLowerCase()); return i >= 0 ? i : WEEKDAYS_AR.findIndex((w) => w.split('|').includes(s)); };
function monthDay(mo, d) {
  const y = new Date().getFullYear();
  for (const year of [y, y + 1]) { const k = year + '-' + pad(mo + 1) + '-' + pad(d); if (isDay(k) && k >= today()) return k; }
  return '';
}
const weekendDay = () => weekendDays().map(coming).sort()[0]; // weekendDays() is a setting, see app.js

// Each rule is tried at the end of the text, again and again, so "weekly on friday at 6pm" works in any order
const RULES = [
  [/(?:at\s+|@\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)/, (m) => clock(+m[1], +(m[2] || 0), m[3])],
  [/(?:at\s+|@\s*)?(\d{1,2}):(\d{2})/, (m) => clock(+m[1], +m[2])],
  [new RegExp('(?:every|each)\\s+(' + WD + ')'), (m) => ({ rep: 'd7', day: coming(weekdayOf(m[1])) })],
  [new RegExp('كل\\s+يوم\\s+(' + WDA + ')'), (m) => ({ rep: 'd7', day: coming(weekdayOf(m[1])) })],
  [/every\s*day|each day|daily|كل يوم/, () => ({ rep: 'd1' })],
  [/every other week|every two weeks|fortnightly|biweekly|كل [أا]سبوعين/, () => ({ rep: 'd14' })],
  [/every week|each week|weekly|كل [أا]سبوع/, () => ({ rep: 'd7' })],
  [/every month|each month|monthly|كل شهر/, () => ({ rep: 'm1' })],
  [/every\s+(\d{1,3})\s+(day|week|month)s?/, (m) => { const rep = m[2] === 'month' ? 'm' + +m[1] : 'd' + m[1] * (m[2] === 'week' ? 7 : 1); return isRep(rep) && { rep }; }],
  [/(?:for\s+|by\s+)?(?:the\s+)?day after tomorrow|بعد بكر[ةه]/, () => ({ day: addDays(today(), 2) })],
  [/(?:for\s+|by\s+)?today|النهارد[ةه]|اليوم/, () => ({ day: today() })],
  [/(?:for\s+)?tonight|الليل[ةه]/, () => ({ day: today(), time: '20:00' })],
  [/(?:for\s+|by\s+)?(?:tomorrow|tmrw)|بكر[ةه]|غد[اً]+/, () => ({ day: addDays(today(), 1) })],
  [/(?:for\s+|on\s+|at\s+)?(?:the\s+|this\s+)weekend/, () => ({ day: weekendDay() })],
  [/next week/, () => ({ day: addDays(today(), 7) })],
  [/in\s+(\d{1,3})\s+(day|week)s?/, (m) => ({ day: addDays(today(), m[1] * (m[2] === 'week' ? 7 : 1)) })],
  [new RegExp('(?:on\\s+|by\\s+|for\\s+)?(?:this\\s+|next\\s+)?(' + WD + ')'), (m) => ({ day: coming(weekdayOf(m[1])) })],
  [new RegExp('(?:يوم\\s+)?(' + WDA + ')'), (m) => ({ day: coming(weekdayOf(m[1])) })],
  [new RegExp('(?:on\\s+|by\\s+|for\\s+)?(' + MO + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?'), (m) => { const day = monthDay(monthOf(m[1]), +m[2]); return day && { day }; }],
  [new RegExp('(?:on\\s+|by\\s+|for\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(' + MO + ')'), (m) => { const day = monthDay(monthOf(m[2]), +m[1]); return day && { day }; }],
  [/(?:for\s+)?\$\s*(\d{1,6}(?:\.\d{1,2})?)/, (m) => ({ price: +m[1] })],
  [/(?:for\s+)?(\d{1,6}(?:\.\d{1,2})?)\s*(?:egp|l\.?e\.?|pounds?|dollars?|جنيه|ج)/, (m) => ({ price: +m[1] })],
  [/asap|urgent(?:ly)?|right now|ضروري|مستعجل/, () => ({ urgent: true })]
].map(([re, fn]) => [new RegExp('^(.*?\\S)\\s+(?:' + re.source + ')[.!]?$', 'i'), fn]);
const FIRST = new RegExp('^((?:today|tomorrow|tonight|on (?:' + WD + ')|بكرة|النهاردة|urgent))[,:]?\\s+(.+)$', 'i');
function clock(hour, min, half) {
  if (min > 59 || hour > (half ? 12 : 23) || (half && !hour)) return null;
  if (half) hour = hour % 12 + (half.toLowerCase() === 'pm' ? 12 : 0);
  return { time: pad(hour) + ':' + pad(min) };
}
function plan(s) { // { rest, day, time, rep, price, urgent }
  const out = {}, first = s.match(FIRST);
  if (first) s = first[2] + ' ' + first[1];
  for (let again = true; again;) {
    again = false;
    for (const [re, fn] of RULES) {
      const m = latin(s).match(re); // latin() keeps the length, so the text can be cut from s as typed
      const got = m && fn([m[0], ...m.slice(2)]);
      if (!got || Object.keys(got).some((k) => k !== 'day' && k in out)) continue;
      for (const k in got) if (!(k in out)) out[k] = got[k];
      s = s.slice(0, m[1].length);
      again = true;
      break;
    }
  }
  if (out.time && !out.day) { // a time alone means the next time the clock shows it
    const now = new Date();
    out.day = out.time > pad(now.getHours()) + ':' + pad(now.getMinutes()) ? today() : addDays(today(), 1);
  }
  out.rest = s.replace(/\s+(?:on|at|by|for)$/i, '');
  return out;
}

function safeLink(s) {
  s = s.trim();
  if (!s) return '';
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) && !/^[^/]*\.[^/]*:\d/.test(s) ? s : 'https://' + s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && u.href.length <= 2000 ? u.href : '';
  } catch { return ''; }
}
const toPrice = (s) => {
  s = latin(s).replace(/[^\d.,]/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = Math.round(parseFloat(s) * 100) / 100;
  return n > 0 && n < 1e8 ? n : 0;
};

const split = (s) => (s.match(/(?:https?:\/\/\S*[^\s,،;]|\d,\d|[^,،;\n])+/gi) || []).map(tidy).filter((s) => s && !/^(?:please|thanks|thank you|لو سمحت|من فضلك|شكرا)[.!]*$/i.test(s));
const NUM = '(\\d{1,4}(?:[.,]\\d{1,2})?)';
const UNIT = 'kg|kilos?|g|gm|grams?|l|lit(?:er|re)s?|ml|dozen|packs|boxes|bottles|bags|cans|jars|pieces|pcs|rolls|كيلو|جرام|لتر|علب|علبة|كيس|أكياس|زجاجات|زجاجة|كراتين|كرتونة|قطع';
const withUnit = new RegExp('^' + NUM + '\\s*(' + UNIT + ')\\s+(?:of\\s+)?(.+)$', 'i');
const ofUnit = new RegExp('^' + NUM + '\\s*(pack|box|bottle|bag|can|jar|piece|roll)\\s+of\\s+(.+)$', 'i');
const before = /^([1-9]\d{0,2})(?:\s*[x×]\s*|\s+)(?!(?:in|up|way|ply|pin|inch|pack|piece|mm|cm|m|w|watt|v|volt)\b)(.+)$/i;
const after = /^(.+?)\s+[x×]\s*([1-9]\d{0,2})$/i;
// The words around the thing itself: "I'm gonna need … please", "can you add … to my list"
const ASKING = /^(?:(?:please|okay|ok|hey|so|um+|uh+|oh|and|also|maybe)\s+)*(?:(?:i|we)(?:\s+(?:just|also|really|still))*(?:(?:[’']?m|\s+am|[’']?re|\s+are)\s+(?:gonna|going to)|[’']ll|\s+will|[’']?d|\s+would|\s+might|\s+should)?(?:\s+(?:just|also|really|probably))*\s+(?:need|want|have|like|love|wanna|gotta|get|buy|grab|order)\s+(?:to\s+)?(?:(?:buy|get|order|grab|have|pick up)\s+)?|(?:remember|remind me|don[’']?t forget|do not forget)\s+(?:to\s+(?:buy|get|order|grab|pick up)\s+)?|(?:can|could|would) you\s+(?:please\s+)?(?:add|get|buy|put)\s+(?:me\s+)?|(?:let[’']?s|let me)\s+(?:get|buy|order|grab)\s+|(?:buy|pick up)\s+|add\s+(?=.+\s+to\s+(?:my|the)\s+list\b)|(?:(?:عايز[ةه]?|محتاج[ةه]?|اشتري|هات|ممكن|لو سمحت)\s+)+)(.+)$/i;
const POLITE = /[\s,،]+(?:please|thanks|thank you|لو سمحت|من فضلك|شكرا)[.!]*$/i;
function parse(s) {
  const x = {};
  const url = s.match(/https?:\/\/\S+/i);
  if (url) {
    x.link = safeLink(url[0]);
    s = tidy(s.replace(url[0], ' ')) || (x.link ? new URL(x.link).hostname.replace(/^www\./, '') : s);
  }
  if (/^!|!$/.test(s) && /[^!\s]/.test(s)) { x.urgent = true; s = s.replace(/^[!\s]+|[!\s]+$/g, ''); }
  s = s.replace(POLITE, '');
  if (ASKING.test(s)) s = s.replace(ASKING, '$1').replace(/^(?:an?|some|the)\s+(?=\S)/i, '');
  s = s.replace(/^(.+\S)\s+to (?:my|the) list$/i, '$1');
  const { rest, ...more } = plan(s);
  Object.assign(x, more);
  s = rest;
  const n = latin(s);
  let m;
  if ((m = n.match(withUnit) || n.match(ofUnit))) { x.qty = m[1] + ' ' + m[2]; s = s.slice(-m[3].length); }
  else if ((m = n.match(before))) { x.qty = m[1]; s = s.slice(-m[2].length); }
  else if ((m = n.match(after))) { x.qty = m[2]; s = s.slice(0, m[1].length); }
  if (x.qty === '1') delete x.qty;
  x.name = s.slice(0, 80);
  return x;
}

// "someday an espresso machine by march" -> a wish
const WISH = /^(?:someday|one day|wish(?:list)?(?: for)?|i wish for|i dream of|نفسي في)[:,]?\s+(?:(?:i(?:’|')?d like|i want|buy|get)\s+)?(?:an?\s+(?=\S))?(.+)$/i;
const BY = new RegExp('^(.*\\S)\\s+(?:by|in|maybe by)\\s+(' + MO + ')(?:\\s+(\\d{4}))?$', 'i');
function parseWish(s) {
  let m = s.match(WISH);
  if (!m) return null;
  let text = m[1], by = '';
  if ((m = text.match(BY))) {
    const mo = monthOf(m[2]), now = new Date(), y = +m[3] || now.getFullYear() + (mo < now.getMonth() ? 1 : 0);
    text = m[1]; by = y + '-' + pad(mo + 1);
  }
  const { day, time, rep, ...x } = parse(text);
  return intoNote({ ...x, by });
}
// "I bought the milk" / "remove the milk" -> which thing it is about
function command(s) {
  let m = s.match(/^(?:i(?:’|'|\s+ha)?(?:ve)?\s+)?(?:just\s+)?ordered\s+(?:the\s+|some\s+|my\s+|an?\s+)?(.+?)(?:\s+(?:from|on|at)\s+(.+?))?[.!]?$/i) || s.match(/^طلبت\s+(.+?)(?:\s+من\s+(.+))?$/);
  if (m) return { act: 'ordered', name: m[1], from: m[2] || '' };
  m = s.match(/^(?:i(?:’|'|\s+ha)?(?:ve)?\s+)(?:just\s+)?(?:bought|got|picked up)\s+(?:the\s+|some\s+|my\s+)?(.+?)[.!]?$/i) || s.match(/^(?:bought|got)\s+(?:the\s+|some\s+|my\s+)?(.+?)[.!]?$/i) || s.match(/^(?:اشتريت|جبت)\s+(.+)$/);
  if (m) return { act: 'bought', name: m[1] };
  m = s.match(/^(?:remove|delete|cancel|forget)\s+(?:the\s+|my\s+)?(.+?)(?:\s+from\s+(?:my|the)\s+list)?[.!]?$/i) || s.match(/^(?:شيل|امسح|احذف)\s+(.+)$/);
  return m ? { act: 'remove', name: m[1] } : null;
}
