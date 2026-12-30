# Basket Joy

A playful shopping list app. Type or say anything you need, and a little animal puts it in its basket and remembers it for you. The animals are the ones from Daily Joy. The app was called Munchie before version 5 (its friend was a monster until version 16), so the repo, the web address and the storage keys keep that name.

Plain HTML, CSS and JavaScript with no build step. The scripts load in this order and share one scope:

- `index.html`: the markup and the version number
- `styles.css`: layout, themes, dark mode, text sizes
- `words.js`: shopping groups and the words that sort items into them
- `parse.js`: turns "eggs x12 tomorrow at 6pm" into an item
- `pal.js`: the animals, their basket and the street, outfits and levels. The parts of the drawing have their own classes; `styles.css` moves them (`do-…` classes, played by `act()` in core.js)
- `core.js`: storage, photos, pop-ups, sounds, finishing an item
- `pictures.js`: the emoji for each thing, by its English or Arabic name
- `list.js`: the list, swipes, adding, and the Plan, Wishes and animal pages
- `stores.js`: online stores, and orders on the way
- `hear.js`: the microphone that works out by itself if you speak Arabic or English
- `smart.js`: Smart add, which sends a spoken sentence to an AI and shows what it understood
- `findphoto.js`: Find a photo, which searches the web for a picture of an item
- `sheets.js`: every pop-up, from editing to backup
- `basket.js`: things to buy sent over from Daily Joy
- `start.js`: reminders, daily cards, updates, start-up
- `cal.html`: hands a reminder to the iPhone calendar
- `manifest.webmanifest`, the icons and `sw.js`: home screen icon and opening offline

## How it runs

GitHub Pages serves the `main` branch at https://1811000.github.io/munchie/. There is no sign-in and no server: the list is kept in `localStorage` on the device, so nobody else can see it (except what Smart add and Find a photo send, see below), it doesn't sync, and clearing the site's data erases it. People have real lists saved, so every change must keep loading what is already there.

| Key in `localStorage` | Holds |
|---|---|
| `munchie-items` | `[id, { name, done, at }]`, plus `qty`, `price`, `note`, `link`, `photo`, `urgent`, `cat` (group chosen by hand), `list` when set. Since version 5 also `low` (no rush), `day`, `time`, `rep` (`d7`, `m1`), `back`, `nag` and `wish`. (`steps`, a checklist, and `by`, the month for a wish, were moved into `note` in versions 20 and 22.) Since version 22 also `got`, the day it was ticked off: it stays on the list until that day is over, then only `munchie-bought` has it Since version 8 also `shop`, `ordered` and `due` for something ordered online: the store, the day it was ordered and the day it should come |
| `munchie-pending` | changes not saved yet |
| `munchie-history` | what has been added before and its details, for quick add |
| `munchie-bought` | one line for each thing ticked off |
| `munchie-removed` | deleted items, kept for 30 days |
| `munchie-stores` | online stores, `{ name, url, sells }` with `{q}` where the name of the thing goes and `food`, `rest` or nothing (both) for what it sells; the first is the favorite |
| `munchie-lists` | the separate lists; `main` always exists |
| `munchie-game`, `munchie-wear`, `munchie-animal` | points (and badges from before version 22, no longer shown), the outfit, and the animal (an emoji, the bunny when missing) |
| `munchie-met` | the animals have introduced themselves |
| `munchie-pair`, `-taken` | the code that connects Daily Joy, and which deliveries are already here |
| `munchie-trip` | a shopping trip in progress: `{ start, list, ids }` |
| `munchie-name`, `-theme`, `-mode`, `-text`, `-sound`, `-money` | settings |
| `munchie-voice`, `-tongue` | a fixed voice language, if one was chosen, and the choice from before version 24 |
| `munchie-smart`, `-smartnote`, `-code` | Smart add on or off, its first-use note, and a random code for its daily limit |
| `munchie-damaged` | saved items as they were found, when some could not be read |
| `munchie-fired`, `-backed`, `-weekend` and similar | reminders and cards already shown |

Photos are small JPEGs in IndexedDB (`munchie`, store `photos`). A backup file carries all of this.

## Smart add

The microphone can use an AI to understand whole sentences. It runs on the same Cloudflare Worker as Daily Joy, at `/shop`; the code and set-up steps are in https://github.com/1811000/daily-joy/tree/main/push-server. No key belongs in this repo. The Worker gets the spoken sentence, the time, and the names, amounts and days of up to 60 open items, and stores only a daily counter. What is said in Arabic comes back in English.

The browser's own voice typing has to be told the language first. So `hear.js` records the sentence until you stop talking (30 seconds at most) and sends it as a small WAV file to `/hear`, which finds out the language and returns the words. The recording is not kept. The browser's voice typing is still used when Smart add is off and when the server can't listen.

Without the server, `parse.js` reads the words. Either way, when the person stops talking the app shows what it understood, and saves it after one tap. Typed text never leaves the phone.

## Find a photo

In the Edit sheet, Find a photo sends the words searched for to the same Worker, at `/photo`. The Worker asks SerpApi for images (Google, country Egypt) with a key kept as the Worker secret `SERPAPI_KEY`, and sends back up to six small pictures. The one tapped is saved on the phone like any other photo. The free SerpApi plan allows 250 searches a month.

## Release

1. Raise the number in `<meta name="version">` and in every `?v=` in `index.html`, and `V` in `sw.js`. All must match.
2. Merge to `main`. Phones get it by themselves when the app is opened or comes back to the front. With something half done (typing, an open window, shopping), "A new version is ready" shows instead.

## Test

```
pip install playwright
playwright install chromium
python tests/test_words.py    # understanding what is typed
python tests/test_list.py     # list, adding, editing, swipes
python tests/test_plan.py     # days, repeats, wishes, trips, levels
python tests/test_moving.py   # an old saved list, backup, updates
python tests/test_update.py   # a new version comes by itself when the app opens
python tests/test_orders.py   # online stores and orders on the way
python tests/test_pictures.py # the right emoji, while typing and in the list
python tests/test_touch.py    # real finger movements: sheets and swipes
python tests/test_findphoto.py # finding a photo, with a pretend search
python tests/test_basket.py   # things sent over from Daily Joy, with a pretend server
python tests/test_hear.py     # the microphone, with a pretend voice and server
python tests/test_smart.py    # Smart add, with a pretend AI
python tests/test_friend.py   # the animal, its basket, its moves and the shopping street
```

Set `CHROME=/path/to/chrome` to use an installed browser instead.
