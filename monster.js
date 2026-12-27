// Munchie: the drawing, the outfits, the levels and the badges.
const WEAR = [ // each one is unlocked at a level
  { id: '', name: 'Nothing', emoji: '🙂', level: 1, svg: '' },
  { id: 'party', hat: true, name: 'Party hat', emoji: '🥳', level: 2, svg: '<path d="M125-46l34 80c-22 8-46 8-68 0z" fill="#6D3BD1"/><path d="M112-14l34 14 7 16-49-20zM98 16l58 20-22 2-38-14z" fill="#FFD23F"/><circle cx="125" cy="-46" r="11" fill="#FF8FA8"/>' },
  { id: 'glasses', name: 'Glasses', emoji: '🤓', level: 3, svg: '<g fill="none" stroke="#1E1033" stroke-width="7"><circle cx="90" cy="84" r="32"/><circle cx="160" cy="84" r="32"/><path d="M118 78q7-7 14 0M58 78l-22-10M192 78l22-10"/></g>' },
  { id: 'bow', name: 'Bow tie', emoji: '🎀', level: 4, svg: '<path d="M125 200l-40-20v40zM125 200l40-20v40z" fill="#2E8BE6" stroke="#1E1033" stroke-width="4" stroke-linejoin="round"/><circle cx="125" cy="200" r="10" fill="#1E1033"/>' },
  { id: 'chef', hat: true, name: 'Chef hat', emoji: '🧑‍🍳', level: 5, svg: '<path d="M84 34V6c-26-4-24-40 4-38 8-22 66-22 74 0 28-2 30 34 4 38v28c-24 8-58 8-82 0z" fill="#fff" stroke="#D9CFE3" stroke-width="4"/><path d="M84 18c26 8 56 8 82 0v16c-24 8-58 8-82 0z" fill="#EDE6F3"/>' },
  { id: 'shades', name: 'Sunglasses', emoji: '😎', level: 6, svg: '<path d="M52 66h146l-6 24c-6 24-48 24-56 0l-4-10h-14l-4 10c-8 24-50 24-56 0z" fill="#1E1033"/><path d="M68 74l20 0-14 22zM144 74h20l-14 22z" fill="#fff" opacity=".28"/>' },
  { id: 'flower', hat: true, name: 'Flower crown', emoji: '🌸', level: 7, svg: '<path d="M64 44q61-34 122 0" fill="none" stroke="#2E9E4F" stroke-width="9" stroke-linecap="round"/><g fill="#FF8FA8" stroke="#fff" stroke-width="3"><circle cx="72" cy="40" r="14"/><circle cx="125" cy="24" r="17"/><circle cx="178" cy="40" r="14"/></g><g fill="#FFD23F"><circle cx="98" cy="28" r="10"/><circle cx="152" cy="28" r="10"/><circle cx="125" cy="24" r="6"/></g>' },
  { id: 'crown', hat: true, name: 'Crown', emoji: '👑', level: 8, svg: '<path d="M78 36l-10-58 32 24 25-38 25 38 32-24-10 58c-28 9-66 9-94 0z" fill="#FFC629" stroke="#B87900" stroke-width="4" stroke-linejoin="round"/><circle cx="125" cy="20" r="8" fill="#2E8BE6"/><circle cx="96" cy="17" r="6" fill="#E0417C"/><circle cx="154" cy="17" r="6" fill="#E0417C"/>' },
  { id: 'cart', hat: true, name: 'Basket helmet', emoji: '🧺', level: 10, svg: '<path d="M72 30q53-90 106 0" fill="none" stroke="#7A4A1E" stroke-width="9"/><path d="M60 14h130l-12 30c-30 10-76 10-106 0z" fill="#C98A4B" stroke="#7A4A1E" stroke-width="4" stroke-linejoin="round"/><path d="M84 16l6 30M108 16l3 33M142 16l-3 33M166 16l-6 30" stroke="#7A4A1E" stroke-width="4"/>' }
];
const HAT = '<path d="M72 34q28-82 96-60l18 34-20-8 10 34c-32 10-72 10-104 0z" fill="#C81D25"/><path d="M66 24q59 22 118 0v18q-59 20-118 0z" fill="#fff"/><circle cx="188" cy="10" r="13" fill="#fff"/>';
const monster = (wear = '', label = '') => `<svg class="monster" viewBox="${WEAR.find((w) => w.id === wear)?.hat ? '0 -58 250 272' : '0 0 250 214'}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
<path d="M62 52C48 34 46 18 54 8c14 4 28 16 34 32zM188 52c14-18 16-34 8-44-14 4-28 16-34 32z" fill="#FFF3D1"/>
<path d="M125 26c62 0 98 40 98 100 0 58-34 86-98 86s-98-28-98-86c0-60 36-100 98-100z" fill="var(--mon)"/>
<path d="M223 126c0 58-34 86-98 86-40 0-68-11-84-34 60 18 142 6 164-104 12 14 18 32 18 52z" fill="#1E1033" opacity=".16"/>
<g class="m-awake"><circle cx="90" cy="84" r="27" fill="#fff"/><circle cx="160" cy="84" r="27" fill="#fff"/><g class="m-eyes" fill="#2A1238"><circle cx="90" cy="82" r="13"/><circle cx="160" cy="82" r="13"/><circle cx="95" cy="77" r="4.5" fill="#fff"/><circle cx="165" cy="77" r="4.5" fill="#fff"/></g></g>
<g class="m-asleep" fill="none" stroke="#2A1238" stroke-width="8" stroke-linecap="round"><path d="M68 84q22 20 44 0M138 84q22 20 44 0"/></g>
<g class="m-wide"><ellipse cx="125" cy="156" rx="54" ry="38" fill="#2A1238"/><path d="M91 178c8-15 60-15 68 0-10 20-58 20-68 0z" fill="#FF8FA8"/><path d="M92 127l12 17 12-23zM134 121l12 23 12-17z" fill="#fff"/></g>
<g class="m-grin"><path d="M76 138c24 34 74 34 98 0" fill="none" stroke="#2A1238" stroke-width="9" stroke-linecap="round"/><path d="M96 154l10 17 11-10z" fill="#fff"/></g>
<g class="m-frown" fill="none" stroke="#2A1238" stroke-width="9" stroke-linecap="round"><path d="M92 162q33-26 66 0"/></g>
<g class="m-wear">${(WEAR.find((w) => w.id === wear) || WEAR[0]).svg}</g><g class="m-santa">${HAT}</g>
</svg>`;

const TITLES = ['Crumb', 'Nibbler', 'Snacker', 'Muncher', 'Gobbler', 'Basket Buddy', 'Aisle Ace', 'Feast Beast', 'Cart Captain', 'Grand Gourmand',
  'Bargain Baron', 'Pantry Prince', 'Market Marvel', 'Snack Wizard', 'Checkout Champ', 'Trolley Titan', 'Feast Royalty', 'Bottomless Belly', 'Mythic Muncher', 'Living Legend'];
const titleOf = (level) => TITLES[Math.min(level, TITLES.length) - 1];
const xpFor = (level) => 25 * (level - 1) * level; // level 2 at 50 XP, 3 at 150, 4 at 300 ...
const levelOf = (xp) => Math.max(1, Math.floor((1 + Math.sqrt(1 + 4 * Math.max(0, +xp || 0) / 25)) / 2 + 1e-9));

// s: { total, day, cleared, urgent, wishes, trips, weeks, groups, hour, weekend, level }
const BADGES = [
  ['first', '🌱', 'First bite', 'Buy your first thing', (s) => s.total >= 1],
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
  ['lv10', '💎', 'Munch master', 'Reach level 10', (s) => s.level >= 10]
].map(([id, emoji, name, how, ok]) => ({ id, emoji, name, how, ok }));
