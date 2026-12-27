// The shopping friend: Daily Joy's drawn animals, out shopping with a basket. The drawing, the outfits, the levels and the badges.
// Everything is SVG text in parts with their own class (p-head, p-basket …), so styles.css can move each part.
const { ANIMALS, WEAR, STAGES, stageOf, SLOTS, pal, street } = (() => {
const el = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${more}/>`;
const box = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${more}/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flip = (s) => `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;
const both = (s) => s + flip(s); // the same on the other side

// The head is centred on 100,98 and its top is at y 56. ears go behind the head (over: in front), face goes on it, top above it.
const ANIMALS = {
  '🐰': { name: 'Bunny', main: '#f3ecf7', light: '#fff', nose: '#f0728a', teeth: true, ears: el('M70 70 Q52 8 72 6 Q92 6 92 62 Z', '#f3ecf7') + el('M75 60 Q64 18 73 16 Q84 18 84 58 Z', '#ffc3d3'),
    face: oval(100, 116, 19, 13, '#fff'), tail: oval(136, 160, 13, 13, '#fff') },
  '🐱': { name: 'Kitten', main: '#f7a94b', light: '#fff1dc', nose: '#f0728a', ears: el('M58 84 L56 40 Q57 34 63 38 L92 60 Z', '#f7a94b') + el('M63 72 L62 48 L80 61 Z', '#ffc9c4'),
    face: line('M100 57 V71 M88 59 L90 69 M112 59 L110 69', '#e2872a', 5) + oval(100, 116, 21, 14, '#fff1dc') + both(line('M66 112 L47 108 M66 118 L48 121', '#c9742a', 2.4)), tail: line('M130 160 Q168 160 160 126', '#f7a94b', 13) },
  '🐶': { name: 'Puppy', main: '#d79a62', light: '#fff0dd', nose: '#4a2f22', bigNose: true, tongue: true, over: el('M66 62 Q42 60 43 96 Q45 122 58 118 Q70 110 70 78 Z', '#8f5a34'),
    face: oval(82, 92, 15, 18, '#b9794a') + oval(100, 115, 25, 18, '#fff0dd'), tail: line('M130 158 Q154 154 156 134', '#d79a62', 13) },
  '🦊': { name: 'Fox', main: '#f2783c', light: '#fff4e8', nose: '#5a3426', ears: el('M57 86 L48 36 Q49 28 57 33 L94 60 Z', '#f2783c') + el('M48 36 Q49 28 57 33 L64 38 L51 52 Z', '#5a3426') + el('M61 70 L59 48 L78 62 Z', '#fff4e8'),
    face: el('M55 104 Q74 98 88 110 Q100 120 112 110 Q126 98 145 104 Q138 140 100 140 Q62 140 55 104 Z', '#fff4e8'), tail: line('M128 162 Q172 166 168 128', '#f2783c', 22) + oval(168, 124, 11, 13, '#fff4e8') },
  '🐼': { name: 'Panda', main: '#fff', light: '#fff', limbs: '#3a3644', eyes: '#fff', nose: '#3a3644', ears: oval(64, 62, 17, 17, '#3a3644'),
    face: both('<ellipse cx="80" cy="98" rx="14" ry="17" transform="rotate(24 80 98)" fill="#3a3644"/>') },
  '🐥': { name: 'Chick', main: '#ffd54a', light: '#fff0b3', limbs: '#ffc62e', feet: '#f58a2e', beak: true, top: line('M100 58 Q96 44 88 42 M100 58 Q102 42 110 40', '#f2b01e', 5) },
  '🦄': { name: 'Unicorn', main: '#fbf3ff', light: '#fff', nose: '#e58ab8', nostrils: true, ears: el('M66 74 L62 44 Q64 38 70 42 L88 60 Z', '#fbf3ff') + el('M70 64 L68 50 L79 60 Z', '#ffc3e0'),
    top: el('M91 60 L100 20 L109 60 Z', '#ffcf4d', ' stroke="#f2a93b" stroke-width="1.500"') + line('M94 50 L107 45 M96 39 L105 35', '#f2a93b', 3) + flip(el('M108 58 Q134 50 146 76 Q156 104 146 128 Q138 116 140 104 Q128 100 130 86 Q116 82 108 58 Z', '#ff9ed2') + el('M124 62 Q148 66 150 98 Q142 92 138 80 Q128 76 124 62 Z', '#a99bff')),
    face: oval(100, 118, 25, 15, '#ffe3f1'), tail: line('M130 160 Q160 162 158 132', '#ff9ed2', 13) + line('M134 166 Q168 172 168 146', '#a99bff', 7) },
  '🐢': { name: 'Turtle', main: '#8ed16f', light: '#f6edc4', shell: true, nostrils: true, face: both(oval(68, 82, 5, 4, '#74bf58')) + oval(100, 66, 7, 4, '#74bf58') }
};

const WEAR = [ // each one is unlocked at a level
  { id: '', name: 'Nothing', emoji: '🙂', level: 1, svg: '' },
  { id: 'party', name: 'Party hat', emoji: '🥳', level: 2, svg: el('M74 66 L100 14 L126 66 Q100 54 74 66 Z', '#a855f7') + line('M83 48 L112 38 M78 60 L120 52', '#ffd34d', 5) + oval(100, 14, 8, 8, '#ff7eb0') },
  { id: 'glasses', name: 'Glasses', emoji: '🤓', level: 3, svg: '<g fill="#fff" fill-opacity=".25" stroke="#4a3560" stroke-width="4.500"><circle cx="79" cy="97" r="16"/><circle cx="121" cy="97" r="16"/></g>' + line('M95 95 Q100 91 105 95 M63 94 L54 90 M137 94 L146 90', '#4a3560', 4.5) },
  { id: 'bow', name: 'Bow tie', emoji: '🎀', level: 4, svg: el('M100 145 L80 134 Q76 145 80 156 Z M100 145 L120 134 Q124 145 120 156 Z', '#3b82f6') + oval(100, 145, 6, 6, '#1d5fd1') },
  { id: 'chef', name: 'Chef hat', emoji: '🧑‍🍳', level: 5, svg: el('M70 62 Q48 50 62 34 Q72 20 86 28 Q100 10 114 28 Q128 20 138 34 Q152 50 130 62 Z', '#fff', ' stroke="#e3dbea" stroke-width="2"') + el('M70 60 Q100 50 130 60 L129 72 Q100 60 71 72 Z', '#efe8f5') },
  { id: 'shades', name: 'Sunglasses', emoji: '😎', level: 6, svg: el('M56 87 Q100 80 144 87 L141 100 Q138 114 122 113 Q109 112 105 98 Q100 94 95 98 Q91 112 78 113 Q62 114 59 100 Z', '#2f2b4a') + line('M68 92 L64 101 M114 92 L110 101', '#fff', 3) },
  { id: 'flower', name: 'Flower crown', emoji: '🌸', level: 7, svg: line('M60 74 Q100 48 140 74', '#4a9d57', 6) + [[64, 71, '#ff7eb0'], [82, 61, '#ffd34d'], [100, 57, '#ff7eb0'], [118, 61, '#a78bfa'], [136, 71, '#ffd34d']].map(([x, y, c]) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y - 6}" r="5" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('') + oval(x, y, 3.6, 3.6, '#fff')).join('') },
  { id: 'crown', name: 'Crown', emoji: '👑', level: 8, svg: el('M66 68 L60 30 L82 46 L100 22 L118 46 L140 30 L134 68 Q100 54 66 68 Z', '#ffcf3f') + el('M66 68 Q100 54 134 68 L133 60 Q100 47 67 60 Z', '#f0a92a') + oval(100, 40, 5, 6, '#ff5d8f') + both(oval(60, 30, 4.5, 4.5, '#ff5d8f')) },
  { id: 'cart', name: 'Basket helmet', emoji: '🧺', level: 10, svg: line('M66 52 Q100 -14 134 52', '#a5652f', 6) + el('M58 44 H142 L134 70 Q100 56 66 70 Z', '#d99a5b') + line('M74 46 L78 62 M92 46 L93 57 M108 46 L107 57 M126 46 L122 62', '#b8733a', 3) + box(54, 40, 92, 8, 4, '#b8733a') }
];
const SANTA = el('M64 66 Q72 18 118 20 Q146 24 150 50 L138 46 Q136 40 128 40 L136 66 Q100 52 64 66 Z', '#e0353f') + el('M58 66 Q100 46 142 66 Q148 78 136 78 Q100 60 64 78 Q52 78 58 66 Z', '#fff') + oval(149, 54, 9, 9, '#fff');

const STAGES = [[1, 'Baby'], [3, 'Little one'], [6, 'All grown up'], [10, 'Superhero']];
const stageOf = (level) => STAGES.findLastIndex(([from]) => level >= from);
const SLOTS = [[158, 148], [175, 149], [142, 150], [190, 150], [166, 134], [183, 135], [150, 136], [174, 121], [158, 122]]; // where things sit in the basket, in the order they arrive

// items: emojis in the basket. basket: false for none. view: what part of the drawing to show
function pal({ kind = '🐰', level = 1, wear = '', items = [], basket = true, view = basket ? '0 0 236 200' : '0 0 200 200', label = '' } = {}) {
  const k = ANIMALS[kind] || ANIMALS['🐰'], st = stageOf(level), limbs = k.limbs || k.main, ink = k.eyes || '#3a2a33', mouth = k.eyes ? '#3a3644' : '#5a3a3f', w = WEAR.find((x) => x.id === wear) || WEAR[0];
  const part = (c, s) => s ? `<g class="${c}">${s}</g>` : '', sides = (c, s) => s ? part(c, s) + flip(part(c + ' far', s)) : '';
  const arm = `<ellipse cx="68" cy="150" rx="9" ry="17" transform="rotate(28 68 150)" fill="${limbs}"/>`;
  const eyes = part('p-open', both(oval(80, 97, k.eyes ? 6 : 7, k.eyes ? 7 : 8.6, ink) + oval(k.eyes ? 81 : 82.4, 94, 2.7, k.eyes ? 3 : 2.7, k.eyes ? '#3a2a33' : '#fff'))) +
    part('p-happy', both(line('M73 100 Q80 91 87 100', ink, 4.4))) + part('p-shut', both(line('M73 98 Q80 104 87 98', ink, 4)));
  const lips = k.beak ? part('p-smile', el('M86 108 Q100 98 114 108 Q100 124 86 108 Z', '#f58a2e') + line('M88 108.5 Q100 113 112 108.5', '#cf6a17', 2)) + part('p-wow', el('M86 107 Q100 96 114 107 L100 111 Z', '#f58a2e') + el('M88 110 Q100 132 112 110 L100 113 Z', '#cf6a17')) + part('p-frown', el('M88 112 Q100 96 112 112 Q100 107 88 112 Z', '#f58a2e'))
    : (k.nose && !k.nostrils ? k.bigNose ? oval(100, 107, 8, 6, k.nose) : el('M94 106 H106 Q104 113 100 113 Q96 113 94 106 Z', k.nose) : '') + (k.nostrils ? both(oval(94, 112, 2, 2.6, k.nose || '#4c8a3a')) : '') +
      part('p-smile', (k.tongue ? el('M94 119 H106 V126 Q100 134 94 126 Z', '#ff7f93') : '') + (k.teeth ? box(96, 118, 8, 8, 2, '#fff', ' stroke="#d9cbe4"') : '') + line(k.nostrils ? 'M91 120 Q100 128 109 120' : 'M91 116 Q95.500 121 100 115 Q104.500 121 109 116', mouth, 2.8)) +
      part('p-wow', el('M88 117 Q100 113 112 117 Q112 135 100 135 Q88 135 88 117 Z', '#7a3145') + el('M92 128 Q100 121 108 128 Q105 135 100 135 Q95 135 92 128 Z', '#ff7f93')) + part('p-frown', line('M92 122 Q100 114 108 122', mouth, 2.8));
  const things = items.slice(0, SLOTS.length).map((e, i) => [e, i]).reverse().map(([e, i]) => `<text class="p-thing" data-i="${i}" x="${SLOTS[i][0]}" y="${SLOTS[i][1]}" text-anchor="middle" font-size="23">${e}</text>`).join('');
  return `<svg class="pal" viewBox="${view}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
${oval(basket ? 118 : 100, 192, basket ? 82 : 46, 6, '#000', ' class="p-shadow" fill-opacity=".13"')}<g class="p-all"><g class="p-body">
${st === 3 ? part('p-cape', el('M72 134 Q40 170 46 184 Q100 196 154 184 Q160 170 128 134 Z', '#e0416f')) : ''}${st ? flip(part('p-tail', k.tail || '')) : ''}
${k.shell ? oval(100, 156, 46, 32, '#8a6a3f') + oval(100, 154, 40, 28, '#a88350') : ''}${sides('p-foot', oval(82, 183, 15, 9, k.feet || limbs))}${oval(100, 154, 33, 30, k.main)}${oval(100, 160, 21, 21, k.light)}
${st === 0 ? el('M58 152 L68 164 L79 151 L90 164 L101 151 L112 164 L123 151 L133 164 L142 152 Q146 192 100 194 Q54 192 58 152 Z', '#fffaf0', ' stroke="#e8dcc8" stroke-width="2"') + oval(78, 176, 4, 4, '#ffc3d3') + oval(112, 180, 3, 3, '#ffc3d3') : ''}
${st === 2 && wear !== 'bow' ? el('M70 132 Q100 148 130 132 Q132 142 126 146 Q100 156 74 146 Q68 142 70 132 Z', '#3bb3a0') + el('M88 146 L74 170 L88 174 L96 150 Z', '#2f9a89') : ''}${st === 3 ? line('M72 134 Q100 150 128 134', '#e0416f', 6) + el('M100 144 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1 Z', '#ffd34d') : ''}
${part('p-arm', arm)}</g>
<g class="p-head">${sides('p-ear', k.ears)}${oval(100, 98, 47, 42, k.main)}${k.face || ''}${sides('p-ear', k.over)}${k.top || ''}${eyes}${both(oval(65, 111, 7.5, 5, '#ff8fa3', ' fill-opacity=".55"'))}${lips}${wear === 'bow' ? '' : part('p-wear', w.svg)}${part('p-santa', SANTA)}</g>${wear === 'bow' ? part('p-wear', w.svg) : ''}
${basket ? `<g class="p-basket">${line('M134 150 C134 88 198 88 198 150', '#b8733a', 6)}<g class="p-things">${things}</g>${el('M130 150 H202 L195 189 Q194 194 188 194 H144 Q138 194 137 189 Z', '#e0a566')}${line('M148 158 L151 190 M166 158 V190 M184 158 L181 190', '#c4854a', 3)}${line('M134 168 H198 M136 180 H196', '#c4854a', 3)}${box(125, 147, 82, 10, 5, '#b8733a')}${el('M166 185 C152 175 156 165 166 172 C176 165 180 175 166 185 Z', '#ff5d8f')}</g><g class="p-hold"><ellipse cx="131" cy="150" rx="8.500" ry="15" transform="rotate(-62 131 150)" fill="${limbs}"${limbs === '#f3ecf7' || limbs === '#fff' || limbs === '#fbf3ff' ? ' stroke="#ddd0e6" stroke-width="1.500"' : ''}/></g>` : flip(part('p-arm far', arm))}
<g class="p-zzz" font-family="Lilita One" fill="currentColor"><text x="150" y="60" font-size="20">z</text><text x="166" y="42" font-size="26">z</text><text x="186" y="20" font-size="32">z</text></g></g></svg>`;
}

// The street for a shopping trip: six stalls, then the till
const stall = (x, c, es) => `<g>${box(x, 52, 150, 122, 8, '#fff6e6')}${[90, 130].map((y, r) => box(x + 8, y, 134, 6, 3, '#b8733a') + es.slice(r * 4, r * 4 + 4).map((e, i) => `<text x="${x + 26 + i * 33}" y="${y - 3}" font-size="25" text-anchor="middle">${e}</text>`).join('')).join('')}${box(x, 150, 150, 26, 4, c)}${[0, 1, 2, 3, 4, 5].map((i) => el(`M${x - 6 + i * 27} 30h27v26a13.500 13.500 0 0 1-27 0z`, i % 2 ? '#fff' : c)).join('')}</g>`;
const tree = (x) => box(x - 5, 110, 10, 66, 4, '#9a6a45') + oval(x, 92, 26, 34, '#5fb35a') + oval(x - 8, 82, 10, 12, '#7cc873');
const till = (x) => box(x, 110, 170, 66, 8, '#e0416f') + box(x - 6, 102, 182, 12, 6, '#b8733a') + box(x + 96, 62, 54, 40, 6, '#4b4461') + box(x + 103, 69, 40, 18, 3, '#bff0f7') + `<text x="${x + 42}" y="100" font-size="34" text-anchor="middle">💐</text>` + [0, 1, 2, 3, 4, 5, 6].map((i) => el(`M${x - 4 + i * 26} 8 h26 l-13 22 Z`, ['#ffd34d', '#5fd38a', '#5aa9ff', '#ff7eb0'][i % 4])).join('');
const street = () => `<svg viewBox="0 0 1720 210" aria-hidden="true">${box(0, 0, 1720, 210, 0, '#bfe7ff')}${[90, 560, 820, 1290, 1600].map((x, i) => oval(x, 16 + i % 2 * 12, 32, 9, '#fff')).join('')}${box(0, 172, 1720, 38, 0, '#e9b98f')}${box(0, 172, 1720, 5, 0, '#d19c6c')}
${[['#ff5d8f', '🍎 🍌 🍓 🍇 🥕 🥦 🍅 🌽'], ['#3b82f6', '🥛 🧀 🥚 🧈 🍞 🥐 🥖 🍪'], ['#5fb35a', '🧴 🧼 🧻 🪥 🍫 🍬 🍿 🥤'], ['#f58a2e', '🍗 🥩 🐟 🍤 🍚 🍝 🥫 🧂'], ['#a855f7', '💡 🔋 🔌 🎧 📚 ✏️ 🎁 🧸'], ['#0f9fb0', '👕 🧦 👟 🧢 🪴 🌻 🌷 🕯️']].map(([c, es], i) => stall(20 + i * 238, c, es.split(' ')) + (i < 5 ? tree(214 + i * 238) : '')).join('')}${tree(1410)}${till(1500)}</svg>`;
return { ANIMALS, WEAR, STAGES, stageOf, SLOTS, pal, street };
})();

const TITLES = ['New Friend', 'Little Helper', 'List Buddy', 'Basket Bearer', 'Bag Packer', 'Basket Buddy', 'Aisle Ace', 'Market Star', 'Cart Captain', 'Shelf Scout',
  'Bargain Baron', 'Pantry Prince', 'Market Marvel', 'Shopping Wizard', 'Checkout Champ', 'Trolley Titan', 'Basket Royalty', 'Bottomless Basket', 'Mythic Shopper', 'Living Legend'];
const titleOf = (level) => TITLES[Math.min(level, TITLES.length) - 1];
const xpFor = (level) => 25 * (level - 1) * level; // level 2 at 50 XP, 3 at 150, 4 at 300 ...
const levelOf = (xp) => Math.max(1, Math.floor((1 + Math.sqrt(1 + 4 * Math.max(0, +xp || 0) / 25)) / 2 + 1e-9));

// s: { total, day, cleared, urgent, wishes, trips, weeks, groups, hour, weekend, level }
const BADGES = [
  ['first', '🌱', 'First find', 'Buy your first thing', (s) => s.total >= 1],
  ['t10', '🧺', 'Getting going', 'Buy 10 things', (s) => s.total >= 10],
  ['t50', '🛒', 'Full cart', 'Buy 50 things', (s) => s.total >= 50],
  ['t100', '🏆', 'Centurion', 'Buy 100 things', (s) => s.total >= 100],
  ['t250', '🚚', 'By the truckload', 'Buy 250 things', (s) => s.total >= 250],
  ['day5', '⚡', 'Power shopper', 'Buy 5 things in one day', (s) => s.day >= 5],
  ['day10', '🚀', 'Unstoppable', 'Buy 10 things in one day', (s) => s.day >= 10],
  ['clear1', '🎉', 'Nothing left', 'Empty a list of 3 or more', (s) => s.cleared >= 1],
  ['clear5', '🎊', 'Clean sweep', 'Empty 5 lists', (s) => s.cleared >= 5],
  ['clear10', '💯', 'List slayer', 'Empty 10 lists', (s) => s.cleared >= 10],
  ['week3', '🔥', '3 weeks in a row', 'Buy something 3 weeks running', (s) => s.weeks >= 3],
  ['week8', '☄️', 'Two-month streak', 'Buy something 8 weeks running', (s) => s.weeks >= 8],
  ['urgent5', '🎯', 'To the rescue', 'Buy 5 “need it now” things', (s) => s.urgent >= 5],
  ['groups', '🌈', 'All-rounder', 'Buy from 4 different groups', (s) => s.groups >= 4],
  ['trip1', '👟', 'Off we go', 'Finish a shopping trip', (s) => s.trips >= 1],
  ['trip10', '🗺️', 'Explorer', 'Finish 10 shopping trips', (s) => s.trips >= 10],
  ['wish1', '💫', 'Wish granted', 'Get something from your wishlist', (s) => s.wishes >= 1],
  ['early', '🌅', 'Early bird', 'Buy something before 10 am', (s) => s.hour >= 5 && s.hour < 10],
  ['owl', '🦉', 'Night owl', 'Buy something after 10 pm', (s) => s.hour >= 22],
  ['weekend', '🏖️', 'Weekend shopper', 'Buy something on the weekend', (s) => s.weekend],
  ['lv5', '👑', 'Growing up', 'Reach level 5', (s) => s.level >= 5],
  ['lv10', '💎', 'Basket master', 'Reach level 10', (s) => s.level >= 10]
].map(([id, emoji, name, how, ok]) => ({ id, emoji, name, how, ok }));
