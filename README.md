# Munchie

A playful shopping list app. Type anything that pops into your head and Munchie, a hungry little monster, eats it and remembers it for you.

- `index.html` is the whole app: markup, styles and script, with no build step.
- `tests/test_app.py` drives the app in a phone-size browser against a stand-in database.

## How it runs

The app is hosted as a private artifact on claude.ai. Items are saved in the artifact's own database (`claude.use("db")`), in the `items` collection, readable only by its owner. Each item is `{ name, done, at }`. Changes that haven't been saved yet wait in `localStorage` and are retried.

Opened straight from disk the page works, but there is no database, so items stay in that browser.

Pushing to this repo does not update the hosted app. Publish `index.html` to the artifact as well.

## Test

```
pip install playwright
playwright install chromium
python tests/test_app.py
```

Set `CHROME=/path/to/chrome` to use an installed browser instead.
