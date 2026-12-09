# Kartuli · Learn Georgian

A small Duolingo-style app for learning Georgian. Plain HTML/CSS/JS, no build step, so it runs straight on GitHub Pages.

## Use it
- Open the site, enter the access code.
- Progress (XP, streak, completed lessons) is saved in the browser on each device.
- **Phone:** open the site in Safari/Chrome → Share / ⋮ menu → *Add to Home Screen*. It then opens full-screen like an app and works offline.

## Deploy on GitHub Pages
1. Push this folder to the `main` branch of the GitHub repo.
2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)` → Save**.
3. After ~1 minute the site is at `https://<username>.github.io/<repo>/`.

When you change files, bump `VERSION` in `sw.js` so installed phones fetch the new version.

## Files
- `js/data.js` – alphabet, vocabulary, sentences and the unit/lesson layout. Add content here.
- `js/app.js` – login gate, home path, lesson engine and exercise types.
- `css/style.css` – styles (light + dark mode).
- `sw.js`, `manifest.webmanifest`, `icons/` – installable/offline app support.

## About the access code
GitHub Pages only serves static files, so the code check runs in the browser (only a hash of the code is stored). It keeps casual visitors out but isn't real security: anyone who reads the source could get past it. Don't put anything private in this app.

To change the code, compute a new hash in the browser console on the site:
the `hash()` function in `js/app.js` is applied to `"kartuli:" + code.toLowerCase()`; replace `CODE_HASH` with the result.
