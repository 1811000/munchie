# Munchie

A playful shopping list app. Type anything that pops into your head and Munchie, a hungry little monster, eats it and remembers it for you.

- `index.html` is the whole app: markup, styles and script, with no build step.
- `manifest.webmanifest`, the icons and `sw.js` give it a home screen icon and let it open offline.

## How it runs

GitHub Pages serves the `main` branch at https://1811000.github.io/munchie/. There is no sign-in and no server: the list is kept in `localStorage` on the device, so nobody else can see it, it doesn't sync, and clearing the site's data erases it. Each item is `{ name, done, at }`, plus `cat` when its group was chosen by hand and `asked` when "Still want it?" was answered. `munchie-history` holds what has been fed before, for quick add. People have real lists saved, so changes must keep loading these.

The same `index.html` can also run as an artifact on claude.ai, where it saves to the artifact's own database instead.

## Test

```
pip install playwright
playwright install chromium
python tests/test_on_device.py   # the hosted app
python tests/test_useful.py      # favorites, groups, reminders, backup
python tests/test_app.py         # the claude.ai version
```

Set `CHROME=/path/to/chrome` to use an installed browser instead.
