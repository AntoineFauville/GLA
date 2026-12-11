# Kartuli · Learn Georgian

A small set of Georgian-learning apps in plain HTML/CSS/JS. There's no build step, so it runs straight on GitHub Pages. Translations are available in **English and French** (switch from the app menu or Settings).

## The apps (menu at the top left)
- **🔤 Letters**: the alphabet reference, plus a mastery game. You start with 5 letters, and answering a letter right twice in a row masters it (it turns green on the board), which brings a new letter into play. Master all 33 to win. New letters can come in alphabetical or random order, and questions can be letter → sound, sound → letter or mixed.
- **🎓 Kartulingo**: the Duolingo-style course. It has 40 units and about 120 lessons, with ~600 words and ~270 sentences. Exercises cover new-word cards, multiple choice, matching, typing, spelling with letter tiles, building sentences in both directions, and reading words.
- **📖 Reader**: short graded texts in the spirit of *Deda Ena*, the 1876 Georgian primer. Tap a word for its transliteration and meaning, and toggle transliteration or translation for the whole text. The texts are original, written for this app.

- **🧳 Travel / Voyage**: a cheat sheet of 88 phrases for a trip to Georgia (needs, restaurant, shopping, directions, hotel, emergencies, numbers). Each phrase shows the meaning, the Georgian, and a pronunciation written for English or French readers. Tap a phrase to show it full-screen to a local, and there's a Print button for a paper copy. Phrases are in `js/phrases-data.js`.

Theme: ☀️ Light, 🌙 Dark or Auto, from the app menu or Settings.

🔥 = day streak (days in a row with at least one lesson), ⚡ = total XP.

## Use it
- Open the site and enter the access code. Progress is saved in the browser on each device.
- **Sync across devices:** ⚙️ Settings → ☁️ **Account & sync**, then sign in with Google or with an email and password. Each person gets their own account. Progress that's already on the device is merged into the account, and it then follows you to every phone or computer you sign in on, live. Signing out clears it from that device; it stays in the account.
- **Phone:** open the site in Safari or Chrome → Share / ⋮ menu → *Add to Home Screen*. It then opens full-screen like an app and works offline. (In the home-screen app on iPhone, use email and password: Google's pop-up window doesn't work there.)

## Online sync with Firebase (one-time setup)
Accounts and progress are stored in Firebase (free "Spark" plan). Until `js/firebase-config.js` has an `apiKey`, the app runs as before, with progress on each device only.

1. Go to <https://console.firebase.google.com> → **Create a project** (Google Analytics isn't needed).
2. **Build → Authentication → Get started → Sign-in method**: turn on **Google** and **Email/Password**.
3. **Authentication → Settings → Authorized domains → Add domain**: `antoinefauville.github.io` (`localhost` is already there).
4. **Build → Firestore Database → Create database** → *Start in production mode* → choose a location close to you (for example `eur3`).
5. **Firestore → Rules**: replace everything with the contents of `firestore.rules`, then **Publish**. These rules let each person read and write only their own progress.
6. **⚙️ Project settings → General → Your apps → `</>` (Web)** → register an app (no need for Firebase Hosting here) → copy the values from `firebaseConfig` into `js/firebase-config.js`.
7. Commit and push. Done.

How it works: each person's progress is one Firestore document, `users/{uid}`. Merging only ever adds (the best of both copies is kept), so using two devices offline loses nothing. "Reset all progress" also resets the other devices. Theme and the open app stay per device; language, daily goal and the other settings sync.

## Deploy
**GitHub Pages:** push to `main`. In the repo, **Settings → Pages → Deploy from a branch → `main` / `(root)`**. The site is at `https://<username>.github.io/<repo>/`.

**Firebase Hosting** (optional, gives `https://<project-id>.web.app`). It needs Node.js 20 or newer:
```
npm install -g firebase-tools
firebase login
firebase use --add          # pick your project
firebase deploy             # site + Firestore rules
```
`firebase.json` serves this folder as-is, with no build step.

When you change files, bump `VERSION` in `sw.js` so installed phones fetch the new version.

## Adding content
- Course: `js/course/course-*.js`. Each unit is a text block:
  ```
  # Lesson title EN | Lesson title FR | icon
  ka | english; alternatives | français; alternatives | note EN | note FR
  > ka sentence | english; alternatives | français; alternatives
  ```
  Transliteration is generated automatically. The first translation is the one shown; the others are also accepted as answers.
- Reader: `js/reader-data.js`. Write one sentence per line (`ka | en | fr`), and add inflected word forms to `GLOSS`.
- Interface text: `js/i18n.js`.
- Run `node tools/validate.js` after editing. It checks every line has both translations, that the Georgian text has no stray characters, and that every reader word has a meaning.

## Files
- `js/app.js`: access gate, app menu, the three apps and all exercise types.
- `js/alphabet.js`: the 33 letters with pronunciation hints.
- `css/style.css`: styles (light and dark mode).
- `sw.js`, `manifest.webmanifest`, `icons/`: support for installing the app and using it offline.
- `js/firebase-config.js`: your Firebase project's web config (not secret).
- `js/cloud.js`: sign-in and Firestore access, loaded only when a config is set. The merge logic lives in `js/app.js` (section "online sync").
- `firebase.json`, `firestore.rules`, `firestore.indexes.json`: Firebase Hosting and database settings.

## About the access code
GitHub Pages only serves static files, so the code check runs in the browser (only a hash of the code is stored). It keeps casual visitors out but isn't real security: anyone who reads the source could get past it. Synced progress is different: Firestore's rules only let a signed-in person read and write their own document.
