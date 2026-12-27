# Munchie

A playful shopping list app. Type anything that pops into your head and Munchie, a hungry little monster, eats it and remembers it for you.

- `index.html` is the whole app: markup, styles and script, with no build step.
- `manifest.webmanifest`, the icons and `sw.js` give it a home screen icon and let it open offline.

## How it runs

GitHub Pages serves the `main` branch at https://1811000.github.io/munchie/. There is no sign-in and no server: the list is kept in `localStorage` on the device, so nobody else can see it, it doesn't sync, and clearing the site's data erases it. People have real lists saved, so every change must keep loading what is already there.

| Key in `localStorage` | Holds |
|---|---|
| `munchie-items` | `[id, { name, done, at }]`, plus `qty`, `price`, `note`, `link`, `photo`, `urgent`, `cat` (group chosen by hand), `list` and `asked` when set |
| `munchie-pending` | changes not saved yet |
| `munchie-history` | what has been fed before and its details, for quick add |
| `munchie-bought` | one line for each thing ticked off |
| `munchie-removed` | deleted items, kept for 30 days |
| `munchie-lists` | the separate lists; `main` always exists |

Photos are small JPEGs in IndexedDB (`munchie`, store `photos`). A backup file carries all of this.

The same `index.html` can also run as an artifact on claude.ai, where it saves to the artifact's own database instead.

## Release

Raise the number in `<meta name="version">` in `index.html`, then push to `main`. Phones that have the app open show "A new version is ready" when the online number is higher than theirs.

## Test

```
pip install playwright
playwright install chromium
python tests/test_on_device.py   # the hosted app
python tests/test_useful.py      # favorites, groups, reminders, backup
python tests/test_details.py     # quantities, prices, photos, swipes, lists, history
python tests/test_extras.py      # recently removed, update bar, voice
python tests/test_app.py         # the claude.ai version
```

Set `CHROME=/path/to/chrome` to use an installed browser instead.
