// Shopping groups, the words that belong to them, and what Munchie thinks of some foods.
const GROUPS = {
  food: { name: 'Groceries', emoji: '🥕', color: '#16a34a' },
  care: { name: 'Pharmacy', emoji: '🧴', color: '#0ea5e9' },
  home: { name: 'Home', emoji: '🏠', color: '#f97316' },
  web: { name: 'Buy online', emoji: '📦', color: '#8b5cf6' },
  other: { name: 'Everything else', emoji: '🛍️', color: '#ec4899' }
};
const WORDS = {
  food: 'labneh nutella pepsi coke cocacola sprite fanta redbull sushi halawa halva molokhia mulukhiyah oreo kinder snickers twix galaxy indomie zaatar za3tar taameya falafel koshary kofta kebab shawarma basterma feta mozzarella cheddar ketchup mayonnaise mayo mustard nescafe lipton groceries طعمية فلافل مية مياه كاكاو حلاوة لانشون بسطرمة كفتة كباب شاورما كشري زعتر طحينة كاتشب مايونيز نسكافيه بيبسي كوكاكولا سفن نوتيلا اندومي إندومي milk bread egg cheese butter yogurt yoghurt cream coffee tea sugar salt pepper flour rice pasta noodle spaghetti oil vinegar honey jam juice water soda cola chocolate candy cookie biscuit cake chip crisp cracker nut almond peanut cereal oat granola bean lentil chickpea hummus tahini tofu meat beef chicken fish tuna salmon shrimp sausage burger turkey lamb apple banana orange lemon lime grape mango strawberry berry blueberry melon watermelon peach pear pineapple avocado date fig tomato potato onion garlic carrot cucumber lettuce spinach broccoli cabbage eggplant zucchini mushroom corn pea okra ginger parsley mint basil cilantro coriander cumin cinnamon spice sauce ketchup mayo mayonnaise mustard soup pizza toast bagel croissant tortilla wrap snack gum food fruit vegetable veggie yeast vanilla popcorn olive pickle cocoa ice لبن حليب عيش خبز بيض جبنة جبن زبدة زبادي قشطة قهوة بن شاي سكر ملح فلفل دقيق رز أرز مكرونة زيت خل عسل مربى عصير مياه ماء شوكولاتة بسكويت كيك شيبسي مكسرات فول عدس حمص طحينة لحمة لحم فراخ دجاج سمك تونة جمبري تفاح موز برتقال ليمون عنب مانجو فراولة بطيخ بلح تمر طماطم بطاطس بصل ثوم جزر خيار خس سبانخ كوسة باذنجان بامية ملوخية بقدونس نعناع صلصة كاتشب',
  care: 'shampoo conditioner soap toothpaste toothbrush floss mouthwash deodorant perfume lotion moisturizer moisturiser sunscreen sunblock serum razor tampon pad diaper nappy wipe tissue cotton bandage plaster medicine medication pill tablet vitamin supplement painkiller panadol paracetamol ibuprofen aspirin antibiotic syrup thermometer inhaler makeup mascara lipstick foundation concealer cleanser toner nail prescription contacts ointment شامبو بلسم صابون معجون فرشاة مزيل عطر كريم واقي حفاضات مناديل قطن دواء دوا فيتامين بانادول مسكن مرهم شاش',
  home: 'clorox dettol persil ariel detergent bleach softener sponge broom mop bucket cleaner trash garbage bag foil paper towel napkin bulb lamp candle battery bottle plate bowl cup mug glass fork spoon knife pan pot lid tray jar container box basket hanger pillow blanket sheet duvet curtain rug carpet mat mirror frame vase plant soil seed chair table shelf drawer hook screw nail hammer screwdriver drill tape glue rope paint brush lightbulb matches lighter freshener key lock لمبة شمعة شمع بطارية بطاريات إسفنجة مكنسة ممسحة منظف مسحوق كلور أكياس فويل فوط فوطة طبق أطباق كوباية معلقة سكينة حلة طاسة مخدة بطانية ملاية ستارة سجادة مراية كرسي ترابيزة رف',
  web: 'charger cooker frother timer fryer filter desk microwave toaster scale dispenser holder organizer machine cable adapter headphone earphone earbud airpods speaker phone laptop tablet ipad kindle keyboard mouse monitor camera tripod case cover stand printer ink usb ssd router watch strap machine fan heater blender kettle iron book notebook pen pencil planner sticker sock shoe sneaker sandal slipper boot shirt tshirt t-shirt blouse jeans trouser pants shorts skirt dress jacket coat hoodie sweater scarf hat cap glove belt bra underwear pajama glasses sunglasses backpack handbag purse wallet umbrella jewelry necklace ring earring bracelet toy lego puzzle game gift present suitcase yoga dumbbell شاحن كابل سماعة سماعات موبايل كفر جراب ماوس كيبورد طابعة كتاب كتب كشكول قلم شراب شرابات جزمة حذاء كوتشي قميص تيشيرت بنطلون فستان جيبة جاكيت بلوزة طرحة شنطة محفظة ساعة نظارة لعبة هدية'
};
const PHRASES = {
  food: ['ice cream', 'sour cream', 'orange juice', 'baking powder', 'baking soda', 'cat food', 'dog food', 'tea bag', 'nut butter', 'ice cube'],
  care: ['face cream', 'hand cream', 'eye cream', 'night cream', 'shaving cream', 'body cream', 'hair cream', 'hair oil', 'body oil', 'face wash', 'body wash', 'face mask', 'hair mask', 'nail polish', 'cotton pad', 'sanitary pad', 'contact lens', 'eye drop', 'baby wipe', 'hair brush', 'makeup brush', 'vitamin tablet', 'hand soap', 'wet wipe', 'فرشاة سنان', 'فرشة سنان'],
  home: ['dish soap', 'washing powder', 'cling film', 'kitchen roll', 'freezer bag', 'sandwich bag', 'vacuum cleaner', 'laundry soap', 'dishwasher tablet', 'toilet paper', 'paper towel', 'baking tray', 'water bottle', 'coffee table', 'coffee cup', 'tea cup', 'trash bag', 'glass cleaner', 'cat litter', 'صابون مواعين'],
  web: ['phone case', 'phone cover', 'coffee machine', 'coffee maker', 'hair dryer', 'power bank', 'screen protector', 'mouse pad', 'gift card', 'gift box', 'water filter', 'pencil case', 'yoga mat', 'laptop bag', 'باور بانك']
};
const wordGroup = new Map();
for (const g in WORDS) for (const w of WORDS[g].split(' ')) if (!wordGroup.has(w)) wordGroup.set(w, g);
const phraseGroup = Object.entries(PHRASES).flatMap(([g, list]) => list.map((x) => [x, g])).sort((a, b) => b[0].length - a[0].length);
const forms = (w) => [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/^ال/, '')];
function guess(name) {
  const words = name.toLowerCase().match(/[\p{L}\p{M}\d-]+/gu) || [];
  const text = ' ' + words.map((w) => forms(w).find((f) => wordGroup.has(f)) || w.replace(/s$/, '')).join(' ') + ' ';
  const raw = ' ' + words.join(' ') + ' ';
  for (const [x, g] of phraseGroup) if (text.includes(' ' + x + ' ') || raw.includes(' ' + x + ' ')) return g;
  // English puts the thing itself last ("oat milk"), Arabic puts it first
  if (!/[\u0600-\u06ff]/.test(name)) words.reverse();
  for (const w of words) for (const f of forms(w)) if (wordGroup.has(f)) return wordGroup.get(f);
  return 'other';
}

// Things for the house that get used up are bought with the groceries; a lamp or a pan is not
const USED_UP = /detergent|bleach|softener|sponge|(?<!vacuum )cleaner|(trash|garbage|bin|freezer|sandwich) bags?|foil|cling film|(toilet|baking|kitchen) (paper|roll)|(paper|kitchen) towel|napkin|dish soap|soap|dishwasher (tablet|salt)|washing powder|freshener|matches|litter|clorox|dettol|persil|ariel|إسفنج|اسفنج|منظف|مسحوق|كلور|أكياس|اكياس|فويل|صابون|ديتول|برسيل|معطر|مناديل/i;
const isDaily = (group, name) => group === 'food' || group === 'care' || (group === 'home' && USED_UP.test(name));

// Tested against the whole name, first match wins
const TASTES = [
  [/chocolate|شوكولات/i, ['Chocolate?! I love you.', 'Hide it. I’ll find it.'], 'happy'],
  [/broccoli|spinach|سبانخ/i, ['Hmm. Something green. Fine.', 'I’ll eat it. I won’t smile.'], 'sad'],
  [/onion|بصل/i, ['I’m not crying. You’re crying.', 'Sniff. Onions.'], 'sad'],
  [/coffee|espresso|قهوة|\bبن\b/i, ['Now I’m awake!', 'Coffee! My eyes are open now.'], 'happy'],
  [/cake|cookie|ice cream|candy|biscuit|كيك|بسكويت|آيس كريم/i, ['Dessert first. Always.', 'My sweet tooth says thanks.'], 'happy'],
  [/chil+i|hot sauce|pepper|شطة|فلفل/i, ['Hot hot hot!', 'Spicy. My ears are steaming.'], 'open'],
  [/soap|shampoo|detergent|bleach|صابون|شامبو|كلور/i, ['Bubbles! Hic.', 'Tastes clean. Too clean.'], 'sad'],
  [/sock|shoe|شراب|جزمة/i, ['Chewy. Is this a snack?', 'I hope that one’s clean.'], 'open'],
  [/pizza|burger|fries|بيتزا|برجر/i, ['We’re best friends now.', 'Extra cheese, please.'], 'happy']
];
