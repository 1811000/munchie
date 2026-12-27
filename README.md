# Basket Joy

A playful shopping list app. Type or say anything you need, and Munchie, a hungry little monster, eats it and remembers it for you. The app was called Munchie before version 5, so the repo, the web address and the storage keys keep that name.

Plain HTML, CSS and JavaScript with no build step. The scripts load in this order and share one scope:

- `index.html`: the markup and the version number
- `styles.css`: layout, themes, dark mode, text sizes
- `words.js`: shopping groups and the words that sort items into them
- `parse.js`: turns "eggs x12 tomorrow at 6pm" into an item
- `monster.js`: Munchie, outfits, levels and badges
- `core.js`: storage, photos, pop-ups, sounds, finishing an item
- `list.js`: the list, swipes, adding, and the Plan, Wishes and Munchie pages
- `hear.js`: the microphone that works out by itself if you speak Arabic or English
- `smart.js`: Smart add, which sends a spoken sentence to an AI and shows what it understood
- `sheets.js`: every pop-up, from editing to backup
- `start.js`: reminders, daily cards, updates, start-up
- `cal.html`: hands a reminder to the iPhone calendar
- `manifest.webmanifest`, the icons and `sw.js`: home screen icon and opening offline

## How it runs

GitHub Pages serves the `main` branch at https://1811000.github.io/munchie/. There is no sign-in and no server: the list is kept in `localStorage` on the device, so nobody else can see it (except what Smart add sends, see below), it doesn't sync, and clearing the site's data erases it. People have real lists saved, so every change must keep loading what is already there.

| Key in `localStorage` | Holds |
|---|---|
| `munchie-items` | `[id, { name, done, at }]`, plus `qty`, `price`, `note`, `link`, `photo`, `urgent`, `cat` (group chosen by hand), `list` and `asked` when set. Since version 5 also `low` (no rush), `day`, `time`, `rep` (`d7`, `m1`), `back`, `nag`, `steps`, `wish` and `by` (month to buy a wish) |
| `munchie-pending` | changes not saved yet |
| `munchie-history` | what has been fed before and its details, for quick add |
| `munchie-bought` | one line for each thing ticked off |
| `munchie-removed` | deleted items, kept for 30 days |
| `munchie-lists` | the separate lists; `main` always exists |
| `munchie-game`, `munchie-wear` | points and badges, and the outfit |
| `munchie-trip` | a shopping trip in progress |
| `munchie-name`, `-theme`, `-mode`, `-text`, `-sound`, `-money` | settings |
| `munchie-voice`, `-tongue` | a fixed voice language, if one was chosen, and the choice from before version 7 |
| `munchie-smart`, `-smartnote`, `-code` | Smart add on or off, its first-use note, and a random code for its daily limit |
| `munchie-damaged` | saved items as they were found, when some could not be read |
| `munchie-fired`, `-backed`, `-weekend` and similar | reminders and cards already shown |

Photos are small JPEGs in IndexedDB (`munchie`, store `photos`). A backup file carries all of this.

## Smart add

The microphone can use an AI to understand whole sentences. It runs on the same Cloudflare Worker as Daily Joy, at `/shop`; the code and set-up steps are in https://github.com/1811000/daily-joy/tree/main/push-server. No key belongs in this repo. The Worker gets the spoken sentence, the time, and the names, amounts and days of up to 60 open items, and stores only a daily counter. What is said in Arabic comes back in English.

The browser's own voice typing has to be told the language first. So `hear.js` records the sentence until you stop talking (30 seconds at most) and sends it as a small WAV file to `/hear`, which finds out the language and returns the words. The recording is not kept. The browser's voice typing is still used when a language was chosen in More settings, when Smart add is off, and when the server can't listen.

Without the server, `parse.js` reads the words. Either way, when the person stops talking the app shows what it understood, and saves it after one tap. Typed text never leaves the phone.

## Release

1. Raise the number in `<meta name="version">` and in every `?v=` in `index.html`, and `V` in `sw.js`. All must match.
2. Merge to `main`. Phones that have the app open show "A new version is ready" when the online number is higher than theirs.

## Test

```
pip install playwright
playwright install chromium
python tests/test_words.py    # understanding what is typed
python tests/test_list.py     # list, adding, editing, swipes
python tests/test_plan.py     # days, repeats, wishes, trips, levels
python tests/test_moving.py   # an old saved list, backup, updates
python tests/test_hear.py     # the microphone, with a pretend voice and server
python tests/test_smart.py    # Smart add, with a pretend AI
```

Set `CHROME=/path/to/chrome` to use an installed browser instead.
