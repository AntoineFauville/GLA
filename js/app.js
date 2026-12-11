/* Kartuli: Georgian learning apps (Letters game, Kartulingo course, Reader). No build step. */
(() => {
  "use strict";

  // ================================================================ access gate
  // Only a hash of the access code lives here. This is a convenience lock for a static
  // site, not real security (anyone reading the source could bypass it).
  const CODE_HASH = "1p5fnmq30oy";
  const AUTH_KEY = "kartuli.auth";
  const STORE_KEY = "kartuli.v2";

  function hash(s, seed = 7) {
    let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const codeOk = (code) => hash("kartuli:" + code.trim().toLowerCase()) === CODE_HASH;
  const isAuthed = () => localStorage.getItem(AUTH_KEY) === CODE_HASH;

  // ================================================================ state
  const dayKey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => dayKey(new Date());
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };

  // A function, so every fresh state gets its own objects (a shared `done: {}` would leak between resets).
  // epoch: changes on "reset all progress", so a reset also wins over older copies on other devices.
  // settingsAt: when the synced settings last changed, so the newest settings win.
  const fresh = () => ({
    lang: (navigator.language || "").toLowerCase().startsWith("fr") ? "fr" : "en",
    app: "course", done: {}, xp: 0, streak: 0, lastDay: null, dayXp: 0, dayXpDate: null, goal: 30,
    showTr: true, unlockAll: false, words: {}, letters: null, lettersTab: "game", read: {}, readerTr: false, readerTrans: false,
    theme: "auto", epoch: 0, settingsAt: 0,
  });
  let S = load();
  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(STORE_KEY) || "{}")); }
    catch { return fresh(); }
  }
  const saveLocal = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));
  function save() {
    const fp = settingsPrint();
    if (fp !== lastSettings) { lastSettings = fp; S.settingsAt = Date.now(); }
    saveLocal();
    saveGen++;
    if (cloudUser) schedulePush();
  }
  const todayXp = () => (S.dayXpDate === today() ? S.dayXp : 0);
  const currentStreak = () => (S.lastDay === today() || S.lastDay === yesterday() ? S.streak : 0);
  const wordStat = (k) => S.words[k] || (S.words[k] = { seen: 0, right: 0, wrong: 0 });

  function addXp(n) {
    const t0 = today();
    if (S.lastDay !== t0) { S.streak = S.lastDay === yesterday() ? S.streak + 1 : 1; S.lastDay = t0; }
    if (S.dayXpDate !== t0) { S.dayXp = 0; S.dayXpDate = t0; }
    const before = S.dayXp;
    S.dayXp += n; S.xp += n;
    save();
    return { goalHit: before < S.goal && S.dayXp >= S.goal };
  }

  // ================================================================ online sync (Firebase)
  // S stays in localStorage as before, so the app works offline and without an account.
  // When signed in, it is also stored in Firestore (one document per person) and merged with
  // the copy there, so every device ends up with the same progress. Merging only ever adds:
  // the best of both copies is kept, so nothing is lost when two devices were used offline.
  const SCRIPT_URL = document.currentScript ? document.currentScript.src : location.href;
  const CLOUD_CFG = window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey ? window.FIREBASE_CONFIG : null;
  const SETTING_KEYS = ["lang", "goal", "showTr", "unlockAll", "readerTr", "readerTrans"]; // theme and current app stay per device
  const PROGRESS_KEYS = ["done", "words", "read", "xp", "streak", "lastDay", "dayXp", "dayXpDate", "letters"];
  const SYNC_KEYS = ["epoch", "settingsAt", ...SETTING_KEYS, ...PROGRESS_KEYS];

  // JSON with sorted keys, so two equal states always give the same string.
  const canon = (v) => JSON.stringify(v === undefined ? null : v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => ((o[key] = x[key]), o), {}) : x));
  const clone = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));
  const pickKeys = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] === undefined ? null : o[k]]));
  const syncCopy = () => pickKeys(S, SYNC_KEYS);
  const settingsPrint = () => canon(pickKeys(S, SETTING_KEYS));
  // Compare tuples left to right: > 0 if a is ahead of b.
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) { if (a[i] > b[i]) return 1; if (a[i] < b[i]) return -1; } return 0; };
  // Which of two letter games to keep: a newer game (restart) wins, then the one further along.
  const lettersRank = (g) => [g.started || 0, (g.mastered || []).length, g.answered || 0, canon(g)];

  let lastSettings = settingsPrint();
  let cloud = null, cloudFailed = false, cloudUser = null;
  let saveGen = 0, syncedGen = 0, pushTimer = null, pushChain = Promise.resolve();
  let syncStatus = "", syncTime = null, syncErr = "";

  // The letters game object is replaced in place, so an open game keeps working on the live copy.
  function setLetters(g) {
    if (!g || !S.letters) { S.letters = clone(g); return; }
    for (const k of Object.keys(S.letters)) delete S.letters[k];
    Object.assign(S.letters, clone(g));
  }

  // Merge a stored copy `r` into S, in place. Order doesn't matter: merging A into B or B into A
  // gives the same result, so devices always agree in the end.
  function mergeIn(r) {
    r = Object.assign(pickKeys(fresh(), SYNC_KEYS), r);
    const re = r.epoch || 0, le = S.epoch || 0;
    if (re > le) {
      // The other copy was reset after this one: its progress replaces ours.
      S.epoch = re;
      for (const k of PROGRESS_KEYS) if (k === "letters") setLetters(r.letters); else S[k] = clone(r[k]);
    } else if (re === le) {
      for (const k in r.done || {}) S.done[k] = Math.max(S.done[k] || 0, r.done[k] || 0);
      for (const k in r.words || {}) {
        const a = S.words[k] || (S.words[k] = { seen: 0, right: 0, wrong: 0 }), b = r.words[k] || {};
        for (const f of ["seen", "right", "wrong"]) a[f] = Math.max(a[f] || 0, b[f] || 0);
      }
      for (const k in r.read || {}) if (r.read[k]) S.read[k] = true;
      S.xp = Math.max(S.xp || 0, r.xp || 0);
      if (cmp([r.lastDay || "", r.streak || 0], [S.lastDay || "", S.streak || 0]) > 0) { S.lastDay = r.lastDay; S.streak = r.streak; }
      if (cmp([r.dayXpDate || "", r.dayXp || 0], [S.dayXpDate || "", S.dayXp || 0]) > 0) { S.dayXpDate = r.dayXpDate; S.dayXp = r.dayXp; }
      if (r.letters && (!S.letters || cmp(lettersRank(r.letters), lettersRank(S.letters)) > 0)) setLetters(r.letters);
    }
    // Settings: the most recently changed copy wins.
    if (cmp([r.settingsAt || 0, canon(pickKeys(r, SETTING_KEYS))], [S.settingsAt || 0, settingsPrint()]) > 0) {
      S.settingsAt = r.settingsAt;
      for (const k of SETTING_KEYS) S[k] = r[k];
      lastSettings = settingsPrint();
    }
  }

  // Merge a stored JSON copy into S. Returns S's merged JSON (to store) and what changed here.
  function absorb(remote) {
    const before = canon(syncCopy()), lettersBefore = canon(S.letters);
    if (remote) { try { mergeIn(JSON.parse(remote)); } catch (e) { console.warn("Ignoring unreadable online progress", e); } }
    const out = canon(syncCopy());
    return { out, changed: out !== before, lettersChanged: canon(S.letters) !== lettersBefore };
  }
  function showMerged(changed, lettersChanged) {
    if (!changed) return;
    saveLocal();
    refreshView(lettersChanged);
  }

  function schedulePush(delay = 2500) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, delay);
  }
  // Sync now: read the online copy, merge both ways, store the result. Resolves when done.
  function pushNow() {
    clearTimeout(pushTimer); pushTimer = null;
    pushChain = pushChain.then(doPush, doPush);
    return pushChain;
  }
  async function doPush() {
    if (!cloud || !cloudUser) return;
    const uid = cloudUser.uid, gen = saveGen;
    let changed = false, lettersChanged = false;
    setSync("syncing");
    try {
      await cloud.sync(uid, (remote) => {
        if (!cloudUser || cloudUser.uid !== uid) throw new Error("signed out");
        const r = absorb(remote);
        changed = changed || r.changed; lettersChanged = lettersChanged || r.lettersChanged;
        return r.out;
      });
      syncedGen = Math.max(syncedGen, gen);
      setSync("ok");
    } catch (e) {
      if (cloudUser && cloudUser.uid === uid) setSync(e.code === "unavailable" || navigator.onLine === false ? "offline" : "error", e);
    }
    showMerged(changed, lettersChanged);
  }

  // Firestore told us the online copy changed (another device, or our own write coming back).
  function onRemote(uid, remote) {
    if (!cloudUser || cloudUser.uid !== uid) return;
    const r = absorb(remote);
    showMerged(r.changed, r.lettersChanged);
    if (r.out !== remote) schedulePush(500); // this device has something the online copy lacks
    else if (saveGen === syncedGen) setSync("ok");
  }
  function onUser(u) {
    const was = cloudUser && cloudUser.uid;
    cloudUser = u;
    if (u && u.uid !== was) pushNow();
    if (!u) setSync("");
    if (currentViewFn === Account || currentViewFn === Settings) currentView();
  }
  function onCloudError(e) {
    console.warn("Sync", e);
    setSync("error", e);
  }

  function setSync(status, e) {
    syncStatus = status;
    if (status === "ok") syncTime = new Date();
    if (e) syncErr = e.code === "permission-denied" ? t("syncBlocked") : e.code || e.message || String(e);
    const el = document.querySelector(".sync-status");
    if (el) el.textContent = syncLabel();
  }
  function syncLabel() {
    if (syncStatus === "syncing") return t("syncing");
    if (syncStatus === "ok") return t("syncedAt", { time: syncTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    if (syncStatus === "offline") return t("syncOffline");
    if (syncStatus === "error") return t("syncError", { msg: syncErr });
    return "";
  }

  function cloudBoot() {
    if (!CLOUD_CFG || !location.protocol.startsWith("http")) return;
    import(new URL("cloud.js", SCRIPT_URL).href)
      .then((m) => { cloud = m.start(CLOUD_CFG, { onUser, onRemote, onError: onCloudError }); })
      .catch((e) => { cloudFailed = true; console.warn("Online sync unavailable", e); })
      .then(() => { if (currentViewFn === Account) currentView(); });
    window.addEventListener("online", () => { if (cloudUser) schedulePush(500); });
    document.addEventListener("visibilitychange", () => {
      if (!cloudUser) return;
      if (document.visibilityState === "hidden" && pushTimer) pushNow(); // save before the app is closed
      if (document.visibilityState === "visible" && saveGen !== syncedGen) schedulePush(500);
    });
  }

  // ================================================================ helpers
  const $app = document.getElementById("app");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (arr, n) => shuffle(arr).slice(0, n);
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const trim = (s) => (s || "").trim();
  const alts = (s) => (s || "").split(";").map(trim).filter(Boolean);

  function t(key, vars) {
    let s = I18N[S.lang][key];
    if (s === undefined) s = I18N.en[key];
    if (s === undefined) return key;
    if (Array.isArray(s)) s = rand(s);
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }
  const loc = (o) => (o && (o[S.lang] || o.en)) || "";

  function toast(msg, ms = 2200) {
    document.querySelectorAll(".toast").forEach((x) => x.remove());
    const el = document.createElement("div");
    el.className = "toast"; el.innerHTML = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  // Transliteration, generated from the alphabet table.
  const LETTER = Object.fromEntries(ALPHABET.map((l) => [l.ka, l]));
  const translit = (s) => [...s].map((c) => (LETTER[c] ? LETTER[c].tr : c)).join("");
  const isKa = (c) => c >= "ა" && c <= "ჿ";

  // Text-to-speech: buttons only appear if the device has a Georgian voice.
  let kaVoice = null;
  function findVoice() { if ("speechSynthesis" in window) kaVoice = speechSynthesis.getVoices().find((v) => /^ka/i.test(v.lang)) || null; }
  if ("speechSynthesis" in window) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
  function speak(text) {
    if (!kaVoice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = kaVoice; u.lang = kaVoice.lang; u.rate = 0.85;
    speechSynthesis.speak(u);
  }
  const speakBtn = (text) => (kaVoice ? `<button class="speak" data-speak="${esc(text)}" aria-label="Listen">🔊</button>` : "");

  // ================================================================ course data
  const WORDS = {}, SENTS = {}, UNITS = [];
  UNITS.push({
    id: "alpha", color: "#1f8a5b", alphabet: true,
    title: { en: "The Alphabet", fr: "L'alphabet" },
    desc: { en: "Read Mkhedruli: the 33 Georgian letters", fr: "Lire le mkhedrouli : les 33 lettres géorgiennes" },
    lessons: [
      { id: "alpha-1", title: { en: "Letters 1", fr: "Lettres 1" }, icon: "ა", letters: ["ა","ბ","გ","დ","ე","ვ","ზ","თ"] },
      { id: "alpha-2", title: { en: "Letters 2", fr: "Lettres 2" }, icon: "ი", letters: ["ი","კ","ლ","მ","ნ","ო","პ","ჟ"] },
      { id: "alpha-3", title: { en: "Letters 3", fr: "Lettres 3" }, icon: "რ", letters: ["რ","ს","ტ","უ","ფ","ქ","ღ","ყ"] },
      { id: "alpha-4", title: { en: "Letters 4", fr: "Lettres 4" }, icon: "შ", letters: ["შ","ჩ","ც","ძ","წ","ჭ","ხ","ჯ","ჰ"] },
    ],
  });
  for (const u of COURSE) {
    const [ten, tfr] = u.title.split("|").map(trim), [den, dfr] = u.desc.split("|").map(trim);
    const unit = { id: u.id, color: u.color, title: { en: ten, fr: tfr }, desc: { en: den, fr: dfr }, lessons: [] };
    let lesson = null;
    for (const raw of u.body.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("//")) continue;
      if (line[0] === "#") {
        const [a, b, icon] = line.slice(1).split("|").map(trim);
        lesson = { id: u.id + "-" + (unit.lessons.length + 1), title: { en: a, fr: b }, icon, words: [], sentences: [] };
        unit.lessons.push(lesson);
        continue;
      }
      const sentence = line[0] === ">";
      const p = (sentence ? line.slice(1) : line).split("|").map(trim);
      if (sentence) {
        const id = lesson.id + ":" + lesson.sentences.length;
        SENTS[id] = { id, ka: p[0], tr: translit(p[0]), en: alts(p[1]), fr: alts(p[2]) };
        lesson.sentences.push(id);
      } else {
        const id = p[0] + "#" + alts(p[1])[0];
        WORDS[id] = { id, ka: p[0], tr: translit(p[0]), en: alts(p[1]), fr: alts(p[2]), note: p[3] ? { en: p[3], fr: p[4] || p[3] } : null };
        lesson.words.push(id);
      }
    }
    UNITS.push(unit);
  }
  const ALL_LESSONS = UNITS.flatMap((u) => u.lessons.map((l) => Object.assign(l, { unit: u })));
  const ALL_WORD_KEYS = Object.keys(WORDS);
  const mean = (w) => w[S.lang][0];

  // Reader glossary: inflected forms first, then course vocabulary.
  const GLOSS_MAP = {};
  for (const line of GLOSS.split("\n")) {
    const p = line.split("|").map(trim);
    if (p.length >= 3 && p[0]) GLOSS_MAP[p[0]] = { en: p[1], fr: p[2] };
  }
  for (const w of Object.values(WORDS)) {
    const k = w.ka.replace(/[?!.,]/g, "");
    if (!k.includes(" ") && !GLOSS_MAP[k]) GLOSS_MAP[k] = { en: w.en.slice(0, 3).join("; "), fr: w.fr.slice(0, 3).join("; ") };
  }

  // ================================================================ answer checking
  function normAns(s) {
    let x = " " + s.toLowerCase().replace(/[’‘`´]/g, "'") + " ";
    if (S.lang === "en") {
      x = x.replace(/\bi'm\b/g, "i am").replace(/\bdon't\b/g, "do not").replace(/\bdoesn't\b/g, "does not").replace(/\bit's\b/g, "it is")
        .replace(/\bwhat's\b/g, "what is").replace(/\bwhere's\b/g, "where is").replace(/\bhe's\b/g, "he is").replace(/\bshe's\b/g, "she is")
        .replace(/\byou're\b/g, "you are").replace(/\baren't\b/g, "are not").replace(/\bi'll\b/g, "i will").replace(/\bi'd\b/g, "i would")
        .replace(/\bthat's\b/g, "that is").replace(/\bwe're\b/g, "we are").replace(/\bthey're\b/g, "they are");
    }
    x = x.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9 ]+/g, " ");
    const articles = S.lang === "fr" ? / (le|la|les|l|un|une|des|du|d) /g : / (the|a|an) /g;
    x = x.replace(/\s+/g, " ");
    const stripped = x.replace(articles, " ").replace(articles, " ").replace(/\s+/g, " ").trim();
    return stripped || x.trim(); // "là" -> "la" must not vanish entirely
  }
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function answerVariants(list) {
    const out = [];
    for (const a of list) { out.push(a); const np = a.replace(/\(.*?\)/g, " ").trim(); if (np !== a) out.push(np); a.split("/").forEach((x) => out.push(x)); }
    return [...new Set(out.map(normAns).filter(Boolean))];
  }
  // "ok", "typo" or false
  function checkTyped(input, answers) {
    const got = normAns(input);
    if (!got) return false;
    let best = Infinity;
    for (const want of answerVariants(answers)) {
      if (got === want) return "ok";
      best = Math.min(best, lev(got, want) / Math.max(4, want.length));
    }
    return best <= 0.2 ? "typo" : false;
  }
  const normKa = (s) => s.replace(/[^ა-ჿ\s-]/g, "").replace(/\s+/g, " ").trim();

  // ================================================================ shell
  const APPS = [
    { id: "letters", icon: "🔤", name: "appLetters", desc: "appLettersDesc" },
    { id: "course", icon: "🎓", name: "appCourse", desc: "appCourseDesc" },
    { id: "reader", icon: "📖", name: "appReader", desc: "appReaderDesc" },
    { id: "phrases", icon: "🧳", name: "appPhrases", desc: "appPhrasesDesc" },
  ];
  let currentView = null, currentViewFn = null;
  function render(view, ...args) {
    window.scrollTo(0, 0);
    document.onkeydown = null;
    $app.onclick = null;
    currentView = () => view(...args);
    currentViewFn = view;
    view(...args);
  }
  // Progress changed from another device: redraw screens that only display it. Screens in the
  // middle of an exercise (or with a text box) are left alone, apart from the header counters.
  function refreshView(lettersChanged) {
    const v = currentViewFn;
    if (v === CourseHome || v === ReaderList || v === Settings || (v === LettersApp && (lettersChanged || S.lettersTab === "alpha"))) return currentView();
    const sx = $app.querySelector(".stat.xp"), ss = $app.querySelector(".stat.streak");
    if (sx) sx.textContent = "⚡ " + S.xp;
    if (ss) ss.textContent = "🔥 " + currentStreak();
  }
  const appHome = () => (S.app === "letters" ? LettersApp : S.app === "reader" ? ReaderList : S.app === "phrases" ? Phrasebook : CourseHome);

  // Theme: "auto" follows the device, or force "light" / "dark".
  const darkMq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function applyTheme() {
    const th = S.theme || "auto";
    const dark = th === "dark" || (th === "auto" && darkMq && darkMq.matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#141719" : "#1f8a5b");
  }
  function setTheme(th) { S.theme = th; save(); applyTheme(); }
  if (darkMq && darkMq.addEventListener) darkMq.addEventListener("change", applyTheme);
  const themeSeg = () => `<span class="seg">${[["light", "☀️"], ["dark", "🌙"], ["auto", "Auto"]].map(([k, ic]) =>
    `<button data-theme-set="${k}" class="${(S.theme || "auto") === k ? "on" : ""}" title="${esc(t("theme_" + k))}">${ic}${k === "auto" ? "" : " " + esc(t("theme_" + k))}</button>`).join("")}</span>`;
  const goHome = () => render(appHome());

  function header() {
    const app = APPS.find((a) => a.id === S.app) || APPS[1];
    return `
      <header class="topbar">
        <button class="app-switch" data-menu><span>${app.icon}</span><b>${esc(t(app.name))}</b><span class="caret">▾</span></button>
        <div class="stats">
          <button class="stat streak" data-help="streakHelp" title="${esc(t("streak"))}">🔥 ${currentStreak()}</button>
          <button class="stat xp" data-help="xpHelp" title="${esc(t("xp"))}">⚡ ${S.xp}</button>
        </div>
        <button class="icon-btn" data-settings title="${esc(t("settings"))}">⚙️</button>
      </header>`;
  }
  function bindHeader() {
    const h = $app.querySelector(".topbar");
    if (!h) return;
    h.querySelector("[data-menu]").onclick = openMenu;
    h.querySelector("[data-settings]").onclick = () => render(Settings);
    h.querySelectorAll("[data-help]").forEach((b) => (b.onclick = () => toast(esc(t(b.dataset.help)), 3500)));
  }
  function openMenu() {
    const back = document.createElement("div");
    back.className = "menu-backdrop";
    back.innerHTML = `
      <div class="menu">
        ${APPS.map((a) => `<button class="menu-item ${a.id === S.app ? "active" : ""}" data-app="${a.id}">
          <span class="mi-icon">${a.icon}</span><span><b>${esc(t(a.name))}</b><small>${esc(t(a.desc))}</small></span></button>`).join("")}
        <div class="menu-lang"><span>${esc(t("language"))}</span>
          <span class="seg">${["en", "fr"].map((l) => `<button data-lang="${l}" class="${S.lang === l ? "on" : ""}">${l === "en" ? "🇬🇧 English" : "🇫🇷 Français"}</button>`).join("")}</span>
        </div>
        <div class="menu-lang"><span>${esc(t("theme"))}</span>${themeSeg()}</div>
      </div>`;
    document.body.appendChild(back);
    back.onclick = (e) => {
      const a = e.target.closest("[data-app]"), l = e.target.closest("[data-lang]"), th = e.target.closest("[data-theme-set]");
      if (a) { S.app = a.dataset.app; save(); back.remove(); return goHome(); }
      if (l) { S.lang = l.dataset.lang; save(); back.remove(); return currentView && currentView(); }
      if (th) { setTheme(th.dataset.themeSet); back.querySelectorAll("[data-theme-set]").forEach((b) => b.classList.toggle("on", b === th)); return; }
      if (e.target === back) back.remove();
    };
  }

  // ================================================================ login
  function Login() {
    $app.innerHTML = `
      <form class="login" autocomplete="off">
        <div class="logo ka">ქ</div>
        <h1>Kartuli</h1>
        <p>${esc(t("tagline"))}</p>
        <input type="password" placeholder="${esc(t("accessCode"))}" autocapitalize="none" autocorrect="off" spellcheck="false" />
        <button class="btn" type="submit">${esc(t("enter"))}</button>
        <div class="err"></div>
        <div class="seg center">${["en", "fr"].map((l) => `<button type="button" data-lang="${l}" class="${S.lang === l ? "on" : ""}">${l === "en" ? "🇬🇧 English" : "🇫🇷 Français"}</button>`).join("")}</div>
      </form>`;
    const form = $app.querySelector("form"), input = form.querySelector("input"), err = form.querySelector(".err");
    input.focus();
    form.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => { S.lang = b.dataset.lang; save(); Login(); }));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (codeOk(input.value)) { localStorage.setItem(AUTH_KEY, CODE_HASH); goHome(); }
      else {
        err.textContent = t("wrongCode");
        form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
        input.select();
      }
    };
  }

  // ================================================================ settings
  function Settings() {
    const goals = [10, 20, 30, 50];
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-back>←</button><div class="brand">${esc(t("settings"))}</div><div style="width:38px"></div></header>
      <main class="sheet">
        ${CLOUD_CFG ? `<button class="settings-row link" data-account><span>☁️ ${esc(t("account"))}</span>
          <span class="muted acct-who">${esc(cloudUser ? cloudUser.email || cloudUser.name : t("notSignedIn"))} ›</span></button>` : ""}
        <div class="settings-row"><span>${esc(t("language"))}</span>
          <span class="seg">${["en", "fr"].map((l) => `<button data-lang="${l}" class="${S.lang === l ? "on" : ""}">${l === "en" ? "🇬🇧 EN" : "🇫🇷 FR"}</button>`).join("")}</span></div>
        <div class="settings-row"><span>${esc(t("theme"))}</span>${themeSeg()}</div>
        <div class="settings-row"><span>${esc(t("showTranslit"))} <span class="muted">(gamarjoba)</span></span><button class="switch ${S.showTr ? "on" : ""}" data-toggle="showTr"></button></div>
        <div class="settings-row"><span>${esc(t("unlockAll"))}</span><button class="switch ${S.unlockAll ? "on" : ""}" data-toggle="unlockAll"></button></div>
        <div class="settings-row"><span>${esc(t("dailyGoal"))}</span>
          <span class="seg">${goals.map((g) => `<button data-goal="${g}" class="${S.goal === g ? "on" : ""}">${g}</button>`).join("")}</span></div>
        <div class="settings-row"><span>${esc(t("voice"))}</span><span class="muted">${kaVoice ? esc(kaVoice.name) : esc(t("noVoice"))}</span></div>
        <button class="btn ghost" data-act="logout">${esc(t("logout"))}</button>
        <button class="btn red" data-act="reset">${esc(t("reset"))}</button>
        <p class="muted" style="font-size:13px;text-align:center">${esc(t(cloudUser ? "savedCloud" : CLOUD_CFG ? "savedLocalSync" : "savedLocal"))}</p>
      </main>`;
    $app.onclick = (e) => {
      if (e.target.closest("[data-back]")) return goHome();
      if (e.target.closest("[data-account]")) return render(Account);
      const l = e.target.closest("[data-lang]");
      if (l) { S.lang = l.dataset.lang; save(); return Settings(); }
      const th = e.target.closest("[data-theme-set]");
      if (th) { setTheme(th.dataset.themeSet); return Settings(); }
      const tg = e.target.closest("[data-toggle]");
      if (tg) { S[tg.dataset.toggle] = !S[tg.dataset.toggle]; save(); return Settings(); }
      const g = e.target.closest("[data-goal]");
      if (g) { S.goal = +g.dataset.goal; save(); return Settings(); }
      const a = e.target.closest("[data-act]");
      if (!a) return;
      if (a.dataset.act === "logout") { localStorage.removeItem(AUTH_KEY); render(Login); }
      if (a.dataset.act === "reset" && confirm(t("resetConfirm"))) {
        S = Object.assign(fresh(), pickKeys(S, ["goal", "showTr", "lang", "app", "theme", "settingsAt"]), { epoch: Date.now() });
        save(); toast(esc(t("resetDone"))); goHome();
      }
    };
  }

  // ================================================================ account (online sync)
  const G_LOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
  const AUTH_ERRORS = {
    "auth/invalid-credential": "err_credentials", "auth/wrong-password": "err_credentials", "auth/user-not-found": "err_credentials", "auth/invalid-login-credentials": "err_credentials",
    "auth/email-already-in-use": "err_inUse", "auth/weak-password": "err_weak", "auth/invalid-email": "err_email", "auth/missing-email": "err_email",
    "auth/popup-blocked": "err_popup", "auth/unauthorized-domain": "err_domain", "auth/operation-not-allowed": "err_method",
    "auth/network-request-failed": "err_network", "auth/too-many-requests": "err_tooMany",
  };
  const authError = (e) => (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request" ? "" : AUTH_ERRORS[e.code] ? t(AUTH_ERRORS[e.code]) : e.message || String(e));

  function Account() {
    const u = cloudUser;
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-back>←</button><div class="brand">${esc(t("account"))}</div><div style="width:38px"></div></header>
      <main class="sheet account">
        <div class="cloud-hero">
          <div class="cloud-icon">☁️</div>
          ${u ? `<h2>${esc(t("signedInAs"))}</h2><p><b>${esc(u.email || u.name)}</b></p><p class="muted sync-status">${esc(syncLabel())}</p>`
              : `<h2>${esc(t("syncTitle"))}</h2><p class="muted">${esc(t("syncIntro"))}</p>`}
        </div>
        ${!cloud ? `<p class="muted center">${esc(t(cloudFailed ? "cloudDown" : "cloudLoading"))}</p>` : u ? `
        <button class="btn ghost" data-syncnow>↻ ${esc(t("syncNow"))}</button>
        <button class="btn red" data-signout>${esc(t("signOut"))}</button>
        <p class="muted small center">${esc(t("signOutNote"))}</p>` : `
        <button class="btn ghost" data-google>${G_LOGO}${esc(t("withGoogle"))}</button>
        <div class="or">${esc(t("or"))}</div>
        <form class="auth-form">
          <input type="email" name="email" autocomplete="username" placeholder="${esc(t("email"))}" required />
          <input type="password" name="pw" autocomplete="current-password" placeholder="${esc(t("password"))}" minlength="6" required />
          <div class="err" role="alert"></div>
          <button class="btn" type="submit">${esc(t("signIn"))}</button>
          <button class="btn ghost" type="button" data-signup>${esc(t("createAccount"))}</button>
          <button class="linkish" type="button" data-forgot>${esc(t("forgotPw"))}</button>
        </form>`}
      </main>`;
    const main = $app.querySelector(".account"), form = main.querySelector(".auth-form"), err = main.querySelector(".err");
    const busy = (on) => main.querySelectorAll("button, input").forEach((b) => (b.disabled = on));
    const fail = (e) => {
      busy(false);
      const msg = authError(e);
      if (msg && err) err.textContent = msg; else if (msg) toast(esc(msg), 4000);
    };
    const attempt = (p) => {
      busy(true);
      if (err) err.textContent = "";
      p.then(() => toast(esc(t("signedInToast")), 3000), fail);
    };
    // stopPropagation: otherwise the click reaches the Settings screen's handler too, which would go home.
    $app.querySelector("[data-back]").onclick = (e) => { e.stopPropagation(); render(Settings); };
    if (form) {
      const email = () => form.email.value.trim();
      main.querySelector("[data-google]").onclick = () => attempt(cloud.google());
      form.onsubmit = (e) => { e.preventDefault(); attempt(cloud.signIn(email(), form.pw.value)); };
      main.querySelector("[data-signup]").onclick = () => { if (form.reportValidity()) attempt(cloud.signUp(email(), form.pw.value)); };
      main.querySelector("[data-forgot]").onclick = () => {
        if (!email()) { err.textContent = t("needEmail"); return form.email.focus(); }
        busy(true);
        cloud.resetPassword(email(), S.lang).then(() => { busy(false); err.textContent = ""; toast(esc(t("resetSent", { email: email() })), 5000); }, fail);
      };
    }
    const syncBtn = main.querySelector("[data-syncnow]");
    if (syncBtn) syncBtn.onclick = () => pushNow();
    const outBtn = main.querySelector("[data-signout]");
    if (outBtn) outBtn.onclick = async () => {
      busy(true);
      await pushNow();
      if (saveGen !== syncedGen && !confirm(t("signOutUnsynced"))) return busy(false);
      try { await cloud.signOut(); } catch (e) { return fail(e); }
      // The progress now lives in the account: start this device fresh, keeping its settings.
      S = Object.assign(fresh(), pickKeys(S, [...SETTING_KEYS, "settingsAt", "theme", "app", "lettersTab"]));
      lastSettings = settingsPrint();
      saveLocal();
      toast(esc(t("signedOut")));
      render(Settings);
    };
  }

  // ================================================================ KARTULINGO: home
  const isDone = (id) => (S.done[id] || 0) > 0;
  const isUnlocked = (idx) => S.unlockAll || idx === 0 || isDone(ALL_LESSONS[idx - 1].id) || isDone(ALL_LESSONS[idx].id);
  const seenWordKeys = () => Object.keys(S.words).filter((k) => S.words[k].seen > 0 && WORDS[k]);

  function CourseHome() {
    const xpToday = todayXp(), pct = Math.min(100, Math.round((xpToday / S.goal) * 100));
    const firstOpen = ALL_LESSONS.findIndex((l, i) => isUnlocked(i) && !isDone(l.id));
    const seen = seenWordKeys();
    let idx = 0;
    const units = UNITS.map((u, ui) => {
      const nodes = u.lessons.map((l, li) => {
        const i = idx++, unlocked = isUnlocked(i), crowns = S.done[l.id] || 0;
        const offset = Math.round(Math.sin((li + ui) * 1.3) * 70);
        const cls = !unlocked ? "locked" : i === firstOpen ? "current" : "";
        const icon = !unlocked ? "🔒" : crowns >= 5 ? "👑" : l.icon;
        return `<div class="node-wrap" style="transform:translateX(${offset}px)">
          <button class="node ${cls} ${/^[ა-ჿ]$/.test(icon) ? "ka" : ""}" style="--unit:${u.color}" data-lesson="${l.id}" ${unlocked ? "" : "disabled"}>${esc(icon)}</button>
          <div class="crowns">${crowns ? "★".repeat(Math.min(crowns, 5)) : ""}</div>
          <div class="node-label">${esc(loc(l.title))}</div>
        </div>`;
      }).join("");
      const doneCount = u.lessons.filter((l) => isDone(l.id)).length;
      return `<section>
        <div class="unit-head" style="background:${u.color}">
          <small>${esc(t("unit", { n: ui + 1 }))} · ${doneCount}/${u.lessons.length}</small><h2>${esc(loc(u.title))}</h2><p>${esc(loc(u.desc))}</p>
        </div>
        <div class="path">${nodes}</div>
      </section>`;
    }).join("");

    $app.innerHTML = header() + `
      <main class="home">
        <div class="daily">
          <div class="row"><span>${esc(t("dailyGoal"))}</span><span>${xpToday} / ${S.goal} XP</span></div>
          <div class="bar"><div style="width:${pct}%"></div></div>
        </div>
        ${seen.length >= 4 ? `
        <div class="practice-card">
          <div style="font-size:34px">🏋️</div>
          <div class="txt"><b>${esc(t("practice"))}</b><span>${esc(t("practiceDesc", { n: seen.length }))}</span></div>
          <button class="btn" data-practice>${esc(t("start"))}</button>
        </div>` : ""}
        ${units}
      </main>`;
    bindHeader();
    $app.onclick = (e) => {
      const node = e.target.closest("[data-lesson]");
      if (node && !node.disabled) return render(Lesson, ALL_LESSONS.find((l) => l.id === node.dataset.lesson));
      if (e.target.closest("[data-practice]")) render(Lesson, null);
    };
    const cur = $app.querySelector(".node.current");
    if (cur) setTimeout(() => cur.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
  }

  // ================================================================ KARTULINGO: exercise builders
  const priorWordKeys = (lessonId) => {
    const out = [];
    for (const l of ALL_LESSONS) { if (l.id === lessonId) break; if (l.words) out.push(...l.words); }
    return out;
  };
  function distractorWords(exclude, n, prefer = []) {
    const ex = new Set(exclude);
    const usedMeaning = new Set(exclude.map((k) => mean(WORDS[k]).toLowerCase()));
    const usedKa = new Set(exclude.map((k) => WORDS[k].ka));
    const out = [];
    for (const k of shuffle(prefer).concat(shuffle(ALL_WORD_KEYS))) {
      const w = WORDS[k];
      if (ex.has(k) || usedMeaning.has(mean(w).toLowerCase()) || usedKa.has(w.ka)) continue;
      out.push(k); ex.add(k); usedMeaning.add(mean(w).toLowerCase()); usedKa.add(w.ka);
      if (out.length >= n) break;
    }
    return out;
  }
  function distinctByMeaning(keys) {
    const seenM = new Set(), seenK = new Set(), out = [];
    for (const k of keys) { const m = mean(WORDS[k]).toLowerCase(); if (seenM.has(m) || seenK.has(WORDS[k].ka)) continue; seenM.add(m); seenK.add(WORDS[k].ka); out.push(k); }
    return out;
  }
  const spellable = (k) => { const w = WORDS[k].ka; return /^[ა-ჿ]{3,9}$/.test(w); };

  const ex = {
    introWord: (k) => ({ kind: "introWord", key: k }),
    introLetter: (ka) => ({ kind: "introLetter", ka }),
    kaToEn: (k, pool) => ({ kind: "choice", key: k, dir: "kaEn", options: shuffle([k, ...distractorWords([k], 3, pool)]) }),
    enToKa: (k, pool) => ({ kind: "choice", key: k, dir: "enKa", options: shuffle([k, ...distractorWords([k], 3, pool)]) }),
    type: (k) => ({ kind: "type", key: k }),
    spell: (k) => ({ kind: "spell", key: k }),
    match: (keys) => ({ kind: "match", keys: pick(distinctByMeaning(shuffle(keys)), 5) }),
    bank: (sKey, dir) => ({ kind: "bank", sKey, dir }),
    letterToSound: (ka, pool) => ({ kind: "letter", ka, dir: "toSound", options: shuffle([ka, ...pick(pool.filter((x) => x !== ka && LETTER[x].tr !== LETTER[ka].tr), 3)]) }),
    soundToLetter: (ka, pool) => ({ kind: "letter", ka, dir: "toLetter", options: shuffle([ka, ...pick(pool.filter((x) => x !== ka), 3)]) }),
    letterMatch: (letters) => ({ kind: "letterMatch", letters: pick(letters, Math.min(5, letters.length)) }),
    read: (k, others) => ({ kind: "read", key: k, options: shuffle([k, ...others]) }),
  };

  function buildAlphabetLesson(lesson) {
    const replay = isDone(lesson.id);
    const alphaLessons = UNITS[0].lessons, idx = alphaLessons.indexOf(lesson);
    const known = alphaLessons.slice(0, idx + 1).flatMap((l) => l.letters);
    const L = lesson.letters, pool = known.length >= 6 ? known : ALPHABET.map((l) => l.ka);
    const head = [], rest = [];
    for (const ka of L) { if (!replay) head.push(ex.introLetter(ka)); head.push(ex.letterToSound(ka, pool)); }
    rest.push(ex.letterMatch(L));
    for (const ka of pick(L, 5)) rest.push(ex.soundToLetter(ka, pool));
    const knownSet = new Set(known);
    const readable = ALL_WORD_KEYS.filter((k) => { const s = WORDS[k].ka.replace(/[\s?.,!-]/g, ""); return s.length >= 2 && [...s].every((c) => knownSet.has(c)); });
    const readSeen = new Set();
    for (const k of shuffle(readable)) {
      if (readSeen.size >= 3) break;
      if (readSeen.has(WORDS[k].ka)) continue;
      readSeen.add(WORDS[k].ka);
      const others = [];
      for (const o of shuffle(readable)) { if (others.length >= 3) break; if (WORDS[o].tr !== WORDS[k].tr && !others.some((x) => WORDS[x].tr === WORDS[o].tr)) others.push(o); }
      rest.push(ex.read(k, others.length === 3 ? others : others.concat(distractorWords([k, ...others], 3 - others.length))));
    }
    if (idx > 0) for (const ka of pick(known.filter((x) => !L.includes(x)), 3)) rest.push(ex.letterToSound(ka, pool));
    return head.concat(shuffle(rest));
  }

  function buildWordLesson(lesson) {
    const replay = isDone(lesson.id), words = lesson.words;
    const prior = priorWordKeys(lesson.id);
    const review = pick(prior.slice(-30), 2).concat(pick(prior, 1)).filter((k, i, a) => a.indexOf(k) === i && !words.includes(k));
    const pool = words.concat(review);
    const head = [], rest = [];
    words.forEach((k, i) => {
      if (!replay && !(wordStat(k).seen > 0)) head.push(ex.introWord(k));
      head.push(i % 2 ? ex.enToKa(k, pool) : ex.kaToEn(k, pool));
    });
    if (pool.length >= 4) rest.push(ex.match(pool));
    for (const k of words) if (Math.random() < 0.4) rest.push(ex.enToKa(k, pool));
    for (const k of pick(words, replay ? 3 : 2)) rest.push(ex.type(k));
    for (const k of pick(words.filter(spellable), replay ? 2 : 1)) rest.push(ex.spell(k));
    lesson.sentences.forEach((s, i) => rest.push(ex.bank(s, (i + (replay ? 1 : 0)) % 2 ? "toEn" : "toKa")));
    for (const k of review) rest.push(Math.random() < 0.5 ? ex.kaToEn(k, pool) : ex.enToKa(k, pool));
    if (replay) for (const s of pick(lesson.sentences, 2)) rest.push(ex.bank(s, Math.random() < 0.5 ? "toEn" : "toKa"));
    return head.concat(shuffle(rest)).slice(0, 20);
  }

  function buildPractice() {
    const seen = seenWordKeys();
    const weight = (k) => { const w = S.words[k]; return (w.wrong + 1) / (w.right + 1) + Math.random(); };
    const focus = seen.sort((a, b) => weight(b) - weight(a)).slice(0, 9);
    const out = [];
    focus.forEach((k, i) => out.push(i % 4 === 0 ? ex.type(k) : i % 4 === 1 ? ex.enToKa(k, seen) : i % 4 === 2 && spellable(k) ? ex.spell(k) : ex.kaToEn(k, seen)));
    if (focus.length >= 4) out.push(ex.match(focus));
    const sents = ALL_LESSONS.filter((l) => isDone(l.id)).flatMap((l) => l.sentences || []);
    for (const s of pick([...new Set(sents)], 3)) out.push(ex.bank(s, Math.random() < 0.5 ? "toEn" : "toKa"));
    return shuffle(out);
  }

  // ================================================================ KARTULINGO: lesson runner
  function Lesson(lesson) {
    const queue = lesson ? (lesson.letters ? buildAlphabetLesson(lesson) : buildWordLesson(lesson)) : buildPractice();
    const run = { lesson, queue, total: queue.length, doneCount: 0, mistakes: 0, answered: 0, start: Date.now() };
    nextExercise(run);
  }

  function nextExercise(run) {
    if (!run.queue.length) return finishLesson(run);
    const e = run.queue.shift();
    window.scrollTo(0, 0);
    const R = RENDERERS[e.kind];
    const pct = Math.round((run.doneCount / run.total) * 100);
    $app.innerHTML = `
      <div class="lesson">
        <div class="lesson-top">
          <button class="icon-btn" data-quit aria-label="Quit">✕</button>
          <div class="bar"><div style="width:${pct}%"></div></div>
        </div>
        <div class="ex">${R.html(e)}</div>
        <div class="foot"><button class="btn" data-check disabled>${esc(t("check"))}</button></div>
      </div>`;
    const foot = $app.querySelector(".foot"), checkBtn = foot.querySelector("[data-check]");
    const ctl = R.mount(e, $app.querySelector(".ex"), (ready) => { checkBtn.disabled = !ready; });

    const quit = () => { if (run.doneCount === 0 || confirm(t("quitConfirm"))) goHome(); };
    $app.querySelector("[data-quit]").onclick = quit;
    $app.querySelector(".ex").addEventListener("click", (ev) => { const s = ev.target.closest("[data-speak]"); if (s) speak(s.dataset.speak); });

    let state = "answer";
    const proceed = () => { if (state === "feedback") nextExercise(run); };
    const doCheck = () => {
      if (state !== "answer" || checkBtn.disabled) return;
      const res = ctl.check();
      state = "feedback";
      if (res.graded) run.answered++;
      if (res.ok) run.doneCount++; else { run.mistakes++; run.queue.push(e); }
      (res.keys || []).forEach((k) => {
        const w = wordStat(k); w.seen++;
        if (res.graded) { if (res.ok) w.right++; else w.wrong++; }
      });
      save();
      if (res.ok && res.silent) return nextExercise(run);
      foot.className = "foot " + (res.ok ? "ok" : "bad");
      foot.innerHTML = `
        <div class="fb-title">${esc(res.ok ? res.title || t("correct") : t("notQuite"))}</div>
        ${res.body ? `<div class="fb-body">${res.body}</div>` : ""}
        <button class="btn ${res.ok ? "" : "red"}" data-next>${esc(t("continue"))}</button>`;
      const nb = foot.querySelector("[data-next]");
      nb.onclick = proceed; nb.focus({ preventScroll: true });
    };
    checkBtn.onclick = doCheck;
    if (ctl.autoCheck) ctl.autoCheck(doCheck);

    document.onkeydown = (ev) => {
      if (ev.key === "Escape") return quit();
      if (ev.key === "Enter") { ev.preventDefault(); if (state === "answer") doCheck(); else proceed(); return; }
      if (state === "answer" && ctl.key && ev.target.tagName !== "TEXTAREA" && ev.target.tagName !== "INPUT") ctl.key(ev);
    };
  }

  function finishLesson(run) {
    const perfect = run.mistakes === 0;
    const gained = (run.lesson ? 10 : 8) + (perfect ? 5 : 0);
    if (run.lesson) S.done[run.lesson.id] = Math.min(5, (S.done[run.lesson.id] || 0) + 1);
    const { goalHit } = addXp(gained);
    const acc = run.answered ? Math.round(((run.answered - run.mistakes) / run.answered) * 100) : 100;
    const secs = Math.round((Date.now() - run.start) / 1000);
    resultScreen({
      emoji: perfect ? "🏆" : "🎉", title: run.lesson ? t("lessonDone") : t("practiceDone"), goalHit,
      stats: [["XP", "+" + gained, "var(--gold)"], [t("accuracy"), Math.max(0, acc) + "%", "var(--green)"], [t("time"), Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"), "var(--blue)"]],
    });
  }

  function resultScreen({ emoji, title, goalHit, stats, onDone = goHome }) {
    $app.innerHTML = `
      <div class="result">
        <div class="emoji">${emoji}</div>
        <h2>${esc(title)}</h2>
        ${goalHit ? `<p><b>${esc(t("goalReached"))}</b> 🔥 ${esc(t("dayStreak", { n: currentStreak() }))}</p>` : `<p class="muted">🔥 ${esc(t("dayStreak", { n: currentStreak() }))}</p>`}
        <div class="result-stats">
          ${stats.map(([label, val, color]) => `<div class="rstat" style="border-color:${color}"><b style="background:${color}">${esc(label)}</b><span>${esc(val)}</span></div>`).join("")}
        </div>
        <button class="btn" data-home style="margin-top:12px">${esc(t("continue"))}</button>
      </div>`;
    $app.querySelector("[data-home]").onclick = onDone;
    document.onkeydown = (ev) => { if (ev.key === "Enter") onDone(); };
  }

  // ================================================================ KARTULINGO: renderers
  // html(e) -> string; mount(e, root, setReady) -> { check(): {ok, graded, keys, body, title, silent}, key?(ev), autoCheck?(fn) }
  const trTag = (s) => (S.showTr ? `<div class="tr">${esc(s)}</div>` : "");
  const answerLine = (w) => `<span class="ka">${esc(w.ka)}</span> ${S.showTr ? `<span class="tr">(${esc(w.tr)})</span>` : ""} = ${esc(w[S.lang].slice(0, 2).join(" / "))}`;
  const noteLine = (w) => (w.note ? `<div class="tr" style="margin-top:4px">💡 ${esc(loc(w.note))}</div>` : "");

  function choiceControl(root, setReady, count) {
    let sel = -1;
    const btns = [...root.querySelectorAll(".choice")];
    const choose = (i) => { sel = i; btns.forEach((b, j) => b.classList.toggle("sel", j === i)); setReady(true); };
    btns.forEach((b, i) => (b.onclick = () => choose(i)));
    return {
      get sel() { return sel; },
      key(ev) { const n = parseInt(ev.key, 10); if (n >= 1 && n <= count) choose(n - 1); },
      mark(correctIdx) { btns.forEach((b, j) => { b.disabled = true; b.classList.remove("sel"); if (j === correctIdx) b.classList.add("ok"); else if (j === sel) b.classList.add("bad"); }); },
    };
  }

  // Tile picker shared by sentence building and spelling.
  function tilePicker(root, tiles, isKaTiles, setReady, onPick) {
    const line = root.querySelector(".answer-line"), bankTiles = [...root.querySelectorAll(".bank .tile")];
    const chosen = [];
    const redraw = () => {
      line.innerHTML = chosen.map((i, pos) => `<button class="tile ${isKaTiles ? "ka" : ""}" data-pos="${pos}">${esc(tiles[i])}</button>`).join("");
      bankTiles.forEach((b, i) => b.classList.toggle("used", chosen.includes(i)));
      setReady(chosen.length > 0);
    };
    root.querySelector(".bank").onclick = (ev) => {
      const tl = ev.target.closest(".tile"); if (!tl || tl.classList.contains("used")) return;
      chosen.push(+tl.dataset.i); if (onPick) onPick(tiles[+tl.dataset.i]); redraw();
    };
    line.onclick = (ev) => { const tl = ev.target.closest(".tile"); if (!tl) return; chosen.splice(+tl.dataset.pos, 1); redraw(); };
    return {
      chosen: () => chosen.map((i) => tiles[i]),
      key(ev) { if (ev.key === "Backspace" && chosen.length) { chosen.pop(); redraw(); } },
      lock() { root.querySelectorAll(".tile").forEach((x) => (x.disabled = true)); },
    };
  }
  const bankHtml = (tiles, isKaTiles, compact) => `
    <div class="answer-line ${compact ? "compact" : ""}"></div>
    <div class="bank">${tiles.map((x, i) => `<button class="tile ${isKaTiles ? "ka" : ""}" data-i="${i}">${esc(x)}</button>`).join("")}</div>`;

  const RENDERERS = {
    introWord: {
      html(e) {
        const w = WORDS[e.key];
        return `<h3>${esc(t("newWord"))}</h3>
          <div class="newword">
            <span class="badge">NEW</span>
            <div class="ka">${esc(w.ka)}</div>
            <div class="tr">${esc(w.tr)}</div>
            <div class="en">${esc(w[S.lang].slice(0, 2).join(" / "))}</div>
            ${w.note ? `<div class="note">💡 ${esc(loc(w.note))}</div>` : ""}
            ${speakBtn(w.ka)}
          </div>`;
      },
      mount(e, root, setReady) {
        setReady(true); speak(WORDS[e.key].ka);
        $app.querySelector("[data-check]").textContent = t("gotIt");
        return { check: () => ({ ok: true, graded: false, keys: [e.key], silent: true }) };
      },
    },

    introLetter: {
      html(e) {
        const l = LETTER[e.ka];
        return `<h3>${esc(t("newLetter"))}</h3>
          <div class="newword">
            <span class="badge">NEW</span>
            <div class="ka" style="font-size:96px;line-height:1.1">${l.ka}</div>
            <div class="en">${esc(l.tr)}</div>
            <div class="note">${esc(loc(l))}</div>
            ${speakBtn(l.ka)}
          </div>`;
      },
      mount(e, root, setReady) {
        setReady(true); speak(e.ka);
        $app.querySelector("[data-check]").textContent = t("gotIt");
        return { check: () => ({ ok: true, graded: false, silent: true }) };
      },
    },

    choice: {
      html(e) {
        const w = WORDS[e.key];
        if (e.dir === "kaEn") {
          return `<h3>${esc(t("whatMeans"))}</h3>
            <div class="prompt">${speakBtn(w.ka)}<div><div class="big ka">${esc(w.ka)}</div>${trTag(w.tr)}</div></div>
            <div class="choices">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span>${esc(mean(WORDS[k]))}</button>`).join("")}</div>`;
        }
        return `<h3>${esc(t("howSay", { w: mean(w) }))}</h3>
          <div class="choices">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span><span><span class="ka">${esc(WORDS[k].ka)}</span>${S.showTr ? `<span class="sub">${esc(WORDS[k].tr)}</span>` : ""}</span></button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        if (e.dir === "kaEn") speak(WORDS[e.key].ka);
        const c = choiceControl(root, setReady, e.options.length), correct = e.options.indexOf(e.key);
        return {
          key: c.key,
          check() {
            const ok = c.sel === correct; c.mark(correct);
            if (e.dir === "enKa") speak(WORDS[e.key].ka);
            const w = WORDS[e.key];
            return { ok, graded: true, keys: [e.key], body: answerLine(w) + noteLine(w) };
          },
        };
      },
    },

    type: {
      html(e) {
        const w = WORDS[e.key];
        return `<h3>${esc(t("typeIn"))}</h3>
          <div class="prompt">${speakBtn(w.ka)}<div><div class="big ka">${esc(w.ka)}</div>${trTag(w.tr)}</div></div>
          <textarea class="type-input" placeholder="${esc(t("typePh"))}" autocapitalize="none" autocomplete="off" spellcheck="false"></textarea>`;
      },
      mount(e, root, setReady) {
        const ta = root.querySelector("textarea"), w = WORDS[e.key];
        speak(w.ka);
        ta.oninput = () => setReady(ta.value.trim().length > 0);
        setTimeout(() => ta.focus({ preventScroll: true }), 50);
        return {
          check() {
            ta.disabled = true;
            // Homonyms (და = and / sister): accept the meanings of every word spelled the same.
            const r = checkTyped(ta.value, Object.values(WORDS).filter((x) => x.ka === w.ka).flatMap((x) => x[S.lang]));
            return { ok: !!r, graded: true, keys: [e.key], title: r === "typo" ? t("typo") : null, body: answerLine(w) + noteLine(w) };
          },
        };
      },
    },

    spell: {
      html(e) {
        const w = WORDS[e.key];
        const letters = [...w.ka];
        const pool = ALPHABET.map((l) => l.ka).filter((c) => !letters.includes(c));
        e._tiles = shuffle(letters.concat(pick(pool, 2)));
        return `<h3>${esc(t("spell", { w: mean(w) }))}</h3>
          <div class="prompt" style="justify-content:center"><div class="big" style="font-size:22px">${esc(w.tr)}</div></div>
          ${bankHtml(e._tiles, true, true)}`;
      },
      mount(e, root, setReady) {
        const w = WORDS[e.key];
        const tp = tilePicker(root, e._tiles, true, setReady);
        return {
          key: tp.key,
          check() {
            tp.lock(); speak(w.ka);
            return { ok: tp.chosen().join("") === w.ka, graded: true, keys: [e.key], body: answerLine(w) };
          },
        };
      },
    },

    match: {
      html(e) {
        const left = shuffle(e.keys), right = shuffle(e.keys);
        return `<h3>${esc(t("matchPairs"))}</h3>
          <div class="match">
            ${left.map((k, i) => `<button class="choice" data-side="l" data-k="${esc(k)}" style="grid-column:1;grid-row:${i + 1}"><span class="ka">${esc(WORDS[k].ka)}</span></button>`).join("")}
            ${right.map((k, i) => `<button class="choice" data-side="r" data-k="${esc(k)}" style="grid-column:2;grid-row:${i + 1}">${esc(mean(WORDS[k]))}</button>`).join("")}
          </div>`;
      },
      mount(e, root, setReady) { return pairMatcher(e.keys, root, setReady, (k) => speak(WORDS[k].ka), true); },
    },

    letterMatch: {
      html(e) {
        const left = shuffle(e.letters), right = shuffle(e.letters);
        return `<h3>${esc(t("matchLetters"))}</h3>
          <div class="match">
            ${left.map((k, i) => `<button class="choice" data-side="l" data-k="${k}" style="grid-column:1;grid-row:${i + 1}"><span class="ka" style="font-size:28px">${k}</span></button>`).join("")}
            ${right.map((k, i) => `<button class="choice" data-side="r" data-k="${k}" style="grid-column:2;grid-row:${i + 1}">${esc(LETTER[k].tr)}</button>`).join("")}
          </div>`;
      },
      mount(e, root, setReady) { return pairMatcher(e.letters, root, setReady, (k) => speak(k), false); },
    },

    letter: {
      html(e) {
        const l = LETTER[e.ka];
        if (e.dir === "toSound") {
          return `<h3>${esc(t("letterSound"))}</h3>
            <div class="letter-card ka">${l.ka}</div>
            <div class="choices grid2">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span>${esc(LETTER[k].tr)}</button>`).join("")}</div>`;
        }
        return `<h3>${esc(t("soundLetter", { s: l.tr }))}</h3>
          <div class="choices grid2">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span><span class="ka" style="font-size:40px">${k}</span></button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        const c = choiceControl(root, setReady, e.options.length), correct = e.options.indexOf(e.ka);
        return {
          key: c.key,
          check() {
            const ok = c.sel === correct; c.mark(correct); speak(e.ka);
            const l = LETTER[e.ka];
            return { ok, graded: true, body: `<span class="ka">${l.ka}</span> = <b>${esc(l.tr)}</b> <span class="tr">· ${esc(loc(l))}</span>` };
          },
        };
      },
    },

    read: {
      html(e) {
        const w = WORDS[e.key];
        return `<h3>${esc(t("readWord"))}</h3>
          <div class="prompt" style="justify-content:center"><div class="big ka" style="font-size:38px">${esc(w.ka)}</div></div>
          <div class="choices">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span>${esc(WORDS[k].tr)}</button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        const c = choiceControl(root, setReady, e.options.length), correct = e.options.indexOf(e.key);
        return {
          key: c.key,
          check() {
            const ok = c.sel === correct; c.mark(correct);
            const w = WORDS[e.key]; speak(w.ka);
            return { ok, graded: true, title: ok ? t("youCanRead") : null, body: `<span class="ka">${esc(w.ka)}</span> = <b>${esc(w.tr)}</b>, ${esc(t("means"))} “${esc(mean(w))}”` };
          },
        };
      },
    },

    bank: {
      html(e) {
        const s = SENTS[e.sKey];
        let target, distract;
        if (e.dir === "toKa") {
          target = normKa(s.ka).split(" ");
          const set = new Set(target);
          distract = [...new Set(ALL_WORD_KEYS.map((k) => normKa(WORDS[k].ka)).filter((x) => x && !x.includes(" ") && !set.has(x)))];
          distract = pick(distract, 3);
        } else {
          target = s[S.lang][0].replace(/[.,!?;:«»"¿¡—()]/g, " ").split(/\s+/).filter(Boolean);
          const set = new Set(target.map((x) => x.toLowerCase()));
          distract = pick([...new Set(ALL_WORD_KEYS.map((k) => mean(WORDS[k])).filter((x) => /^[\p{L}'-]+$/u.test(x) && !set.has(x.toLowerCase())))], 3);
        }
        e._tiles = shuffle(target.concat(distract));
        const toKa = e.dir === "toKa";
        const prompt = toKa
          ? `<div class="prompt"><div class="big" style="font-size:22px">${esc(s[S.lang][0])}</div></div>`
          : `<div class="prompt">${speakBtn(s.ka)}<div><div class="big ka" style="font-size:22px">${esc(s.ka)}</div>${trTag(s.tr)}</div></div>`;
        return `<h3>${esc(toKa ? t("writeKa") : t("translate"))}</h3>${prompt}${bankHtml(e._tiles, toKa)}`;
      },
      mount(e, root, setReady) {
        const s = SENTS[e.sKey];
        if (e.dir === "toEn") speak(s.ka);
        const tp = tilePicker(root, e._tiles, e.dir === "toKa", setReady, e.dir === "toKa" ? speak : null);
        return {
          key: tp.key,
          check() {
            const got = tp.chosen().join(" ");
            // Accept any course sentence that has the same prompt (e.g. two ways to say "hello, how are you?")
            const sameMeaning = Object.values(SENTS).filter((x) => x[S.lang][0] === s[S.lang][0]).map((x) => normKa(x.ka));
            const ok = e.dir === "toKa" ? sameMeaning.includes(normKa(got)) : answerVariants(s[S.lang]).includes(normAns(got));
            tp.lock(); speak(s.ka);
            return { ok, graded: true, body: `<span class="ka">${esc(s.ka)}</span>${S.showTr ? ` <span class="tr">(${esc(s.tr)})</span>` : ""}<br>${esc(s[S.lang][0])}` };
          },
        };
      },
    },
  };

  function pairMatcher(keys, root, setReady, onLeft, isWords) {
    let selL = null, selR = null, found = 0, errors = 0, done;
    root.querySelector(".match").onclick = (ev) => {
      const b = ev.target.closest(".choice"); if (!b || b.classList.contains("done")) return;
      if (b.dataset.side === "l") { selL = b; onLeft(b.dataset.k); } else selR = b;
      root.querySelectorAll(`.choice[data-side="${b.dataset.side}"]`).forEach((x) => x.classList.toggle("sel", x === b));
      if (selL && selR) {
        const a = selL, c = selR; selL = selR = null;
        root.querySelectorAll(".choice.sel").forEach((x) => x.classList.remove("sel"));
        if (a.dataset.k === c.dataset.k) {
          [a, c].forEach((x) => { x.classList.add("ok"); setTimeout(() => { x.classList.remove("ok"); x.classList.add("done"); }, 300); });
          if (++found === keys.length) setTimeout(() => done && done(), 450);
        } else {
          errors++;
          [a, c].forEach((x) => { x.classList.add("bad"); setTimeout(() => x.classList.remove("bad"), 450); });
        }
      }
    };
    return {
      autoCheck(fn) { done = () => { setReady(true); fn(); }; },
      check: () => ({ ok: true, graded: false, keys: isWords ? keys : [], title: errors ? t("allMatched") : t("perfectMatch") }),
    };
  }

  // ================================================================ LETTERS app
  const LETTERS_ALL = ALPHABET.map((l) => l.ka);
  function newLetterGame(order = "alpha", dir = "mixed") {
    const pool = order === "alpha" ? LETTERS_ALL.slice(0, 5) : pick(LETTERS_ALL, 5);
    return { order, dir, pool, score: {}, mastered: [], won: false, last: null, answered: 0, correct: 0, started: Date.now() };
  }
  const G = () => S.letters || (S.letters = newLetterGame());

  function LettersApp() {
    const tab = S.lettersTab || "game";
    $app.innerHTML = header() + `
      <div class="tabs">
        <button data-tab="game" class="${tab === "game" ? "on" : ""}">🎯 ${esc(t("game"))}</button>
        <button data-tab="alpha" class="${tab === "alpha" ? "on" : ""}">🔤 ${esc(t("alphabet"))}</button>
      </div>
      <main id="lmain"></main>`;
    bindHeader();
    $app.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { S.lettersTab = b.dataset.tab; save(); render(LettersApp); }));
    const main = $app.querySelector("#lmain");
    if (tab === "alpha") AlphabetRef(main); else LetterGame(main);
  }

  function AlphabetRef(main) {
    main.className = "sheet";
    const g = S.letters;
    main.innerHTML = `
      <p class="muted">${t("alphaIntro")}</p>
      <div class="alpha-grid">
        ${ALPHABET.map((l) => `<button class="alpha-cell ${g && g.mastered.includes(l.ka) ? "mastered" : ""}" data-l="${l.ka}"><span class="ka">${l.ka}</span><small>${esc(l.tr)}</small></button>`).join("")}
      </div>
      <div id="hint" class="settings-row" style="display:none"></div>
      <p class="muted" style="font-size:14px">${esc(t("tapLetter"))}</p>`;
    main.onclick = (e) => {
      const cell = e.target.closest("[data-l]"); if (!cell) return;
      const l = LETTER[cell.dataset.l], h = main.querySelector("#hint");
      h.style.display = "flex";
      h.innerHTML = `<span class="ka" style="font-size:44px">${l.ka}</span><span style="flex:1"><b>${esc(l.tr)}</b><br><span class="muted">${esc(loc(l))}</span></span>`;
      h.scrollIntoView({ block: "nearest", behavior: "smooth" });
      speak(l.ka);
    };
  }

  function LetterGame(main) {
    const g = G();
    main.className = "lgame";
    if (g.mastered.length >= 33 && !g.won) return LetterWin(main);
    main.innerHTML = `
      <div class="board"></div>
      <div class="lg-progress"><span id="lgCount"></span><div class="bar"><div id="lgBar"></div></div></div>
      <div class="lq"></div>
      <details class="lg-options">
        <summary>⚙️ ${esc(t("orderLabel"))} · ${esc(t("dirLabel"))}</summary>
        <div class="settings-row"><span>${esc(t("orderLabel"))}</span><span class="seg">
          <button data-order="alpha" class="${g.order === "alpha" ? "on" : ""}">${esc(t("orderAlpha"))}</button>
          <button data-order="random" class="${g.order === "random" ? "on" : ""}">${esc(t("orderRandom"))}</button></span></div>
        <div class="settings-row"><span>${esc(t("dirLabel"))}</span><span class="seg">
          ${["toSound", "toLetter", "mixed"].map((d) => `<button data-dir="${d}" class="${g.dir === d ? "on" : ""}">${esc(t("dir" + d[0].toUpperCase() + d.slice(1)))}</button>`).join("")}</span></div>
        <button class="btn ghost" data-restart>↺ ${esc(t("restart"))}</button>
      </details>
      <p class="muted lg-rule">${t("lettersRule")}</p>`;
    drawBoard(main);
    main.querySelectorAll("[data-order]").forEach((b) => (b.onclick = () => { g.order = b.dataset.order; save(); LetterGame(main); }));
    main.querySelectorAll("[data-dir]").forEach((b) => (b.onclick = () => { g.dir = b.dataset.dir; save(); LetterGame(main); }));
    main.querySelector("[data-restart]").onclick = () => { if (confirm(t("restartConfirm"))) { S.letters = newLetterGame(g.order, g.dir); save(); LetterGame(main); } };
    main.querySelector(".board").onclick = (e) => {
      const c = e.target.closest("[data-l]"); if (!c || c.classList.contains("hidden")) return;
      const l = LETTER[c.dataset.l]; toast(`<span class="ka" style="font-size:22px">${l.ka}</span> = <b>${esc(l.tr)}</b> · ${esc(loc(l))}`); speak(l.ka);
    };
    letterQuestion(main);
  }

  function drawBoard(main) {
    const g = G();
    main.querySelector(".board").innerHTML = LETTERS_ALL.map((ka) => {
      const m = g.mastered.includes(ka), p = g.pool.includes(ka), sc = g.score[ka] || 0;
      return `<button class="bcell ${m ? "mastered" : p ? "active" : "hidden"}" data-l="${ka}"><span class="ka">${ka}</span>${p && !m ? `<i>${"●".repeat(sc)}${"○".repeat(2 - sc)}</i>` : ""}</button>`;
    }).join("");
    main.querySelector("#lgCount").textContent = t("mastered", { n: g.mastered.length });
    main.querySelector("#lgBar").style.width = Math.round((g.mastered.length / 33) * 100) + "%";
  }

  function letterQuestion(main) {
    const g = G();
    const unm = g.pool.filter((k) => !g.mastered.includes(k));
    let cands = unm.filter((k) => k !== g.last);
    if (!cands.length) cands = unm;
    if (!cands.length || (g.mastered.length && Math.random() < 0.2)) {
      const rev = g.mastered.filter((k) => k !== g.last);
      cands = rev.length ? rev : g.mastered.length ? g.mastered : LETTERS_ALL;
    }
    const target = rand(cands);
    g.last = target;
    const dir = g.dir === "mixed" ? (Math.random() < 0.5 ? "toSound" : "toLetter") : g.dir;
    const seenLetters = g.pool.concat(g.mastered).filter((k, i, a) => a.indexOf(k) === i);
    const usedTr = new Set([LETTER[target].tr]), opts = [target];
    for (const k of shuffle(seenLetters).concat(shuffle(LETTERS_ALL))) {
      if (opts.length >= 4) break;
      if (opts.includes(k) || usedTr.has(LETTER[k].tr)) continue;
      opts.push(k); usedTr.add(LETTER[k].tr);
    }
    const options = shuffle(opts);
    const L0 = LETTER[target];
    const q = main.querySelector(".lq");
    q.innerHTML = `
      <div class="lq-prompt">${dir === "toSound" ? `<span class="ka">${L0.ka}</span>` : `<span class="snd">${esc(L0.tr)}</span>`}</div>
      <div class="lq-label muted">${esc(dir === "toSound" ? t("letterSound") : t("soundLetter", { s: L0.tr }))}</div>
      <div class="choices grid2">${options.map((k, i) => `<button class="choice" data-k="${k}"><span class="k">${i + 1}</span>${dir === "toSound" ? esc(LETTER[k].tr) : `<span class="ka" style="font-size:38px">${k}</span>`}</button>`).join("")}</div>
      <div class="lq-fb"></div>`;
    let answered = false;
    const answer = (btn) => {
      if (answered) return;
      answered = true;
      const ok = btn.dataset.k === target;
      q.querySelectorAll(".choice").forEach((b) => { b.disabled = true; if (b.dataset.k === target) b.classList.add("ok"); else if (b === btn) b.classList.add("bad"); });
      speak(target);
      g.answered++;
      let newLetter = null, justMastered = false;
      if (ok) {
        g.correct++;
        if (!g.mastered.includes(target)) {
          g.score[target] = (g.score[target] || 0) + 1;
          if (g.score[target] >= 2) {
            g.mastered.push(target);
            justMastered = true;
            addXp(2);
            const sx = $app.querySelector(".stat.xp"), ss = $app.querySelector(".stat.streak");
            if (sx) sx.textContent = "⚡ " + S.xp;
            if (ss) ss.textContent = "🔥 " + currentStreak();
            const remaining = LETTERS_ALL.filter((k) => !g.pool.includes(k));
            if (remaining.length) { newLetter = g.order === "alpha" ? remaining[0] : rand(remaining); g.pool.push(newLetter); }
          }
        }
      } else if (!g.mastered.includes(target)) g.score[target] = 0;
      save();
      const land = () => {
        drawBoard(main);
        const cell = main.querySelector(`.bcell[data-l="${target}"]`);
        if (cell) cell.classList.add(ok ? (justMastered ? "flash" : "pop") : "shake");
        if (newLetter) {
          const nc = main.querySelector(`.bcell[data-l="${newLetter}"]`);
          if (nc) nc.classList.add("arrive");
          toast(esc(t("newInPlay", { l: "" })) + `<span class="ka" style="font-size:22px">${newLetter}</span> = <b>${esc(LETTER[newLetter].tr)}</b>`, 2600);
        }
      };
      const fb = q.querySelector(".lq-fb");
      if (ok) {
        fb.innerHTML = `<div class="lq-ok">✓ <span class="ka">${L0.ka}</span> = ${esc(L0.tr)}</div>`;
        // The letter flies from the card up to its square on the board, then the next question comes.
        const src = dir === "toSound" ? q.querySelector(".lq-prompt .ka") : btn.querySelector(".ka");
        const dst = main.querySelector(`.bcell[data-l="${target}"]`);
        flyLetter(target, src, dst).then(() => {
          if (!main.isConnected) return;
          land();
          if (g.mastered.length >= 33 && !g.won) return setTimeout(() => LetterWin(main), 700);
          setTimeout(() => { if (main.isConnected && q.contains(fb)) letterQuestion(main); }, justMastered ? 450 : 200);
        });
      } else {
        land();
        fb.innerHTML = `<div class="lq-bad"><span class="ka">${L0.ka}</span> = <b>${esc(L0.tr)}</b> · ${esc(loc(L0))}</div><button class="btn red" data-next>${esc(t("next"))}</button>`;
        const nb = fb.querySelector("[data-next]");
        nb.onclick = () => letterQuestion(main);
        nb.focus({ preventScroll: true });
      }
    };
    q.querySelectorAll(".choice").forEach((b) => (b.onclick = () => answer(b)));
    document.onkeydown = (ev) => {
      const n = parseInt(ev.key, 10);
      if (!answered && n >= 1 && n <= 4) answer(q.querySelectorAll(".choice")[n - 1]);
      else if (answered && ev.key === "Enter") { const nb = q.querySelector("[data-next]"); if (nb) { ev.preventDefault(); nb.click(); } }
    };
  }

  // Animate a copy of the letter from `src` to the board square `dst`. Resolves when it lands.
  function flyLetter(ka, src, dst) {
    if (!src || !dst || !document.body.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return new Promise((r) => setTimeout(r, 350));
    const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
    const fromSize = parseFloat(getComputedStyle(src).fontSize), toSize = parseFloat(getComputedStyle(dst).fontSize) || 17;
    const el = document.createElement("div");
    el.className = "flyer ka";
    el.textContent = ka;
    el.style.fontSize = fromSize + "px";
    document.body.appendChild(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2;
    const x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
    const s = toSize / fromSize;
    src.style.visibility = "hidden";
    const anim = el.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(1)`, offset: 0 },
      { transform: `translate(${x0}px, ${y0 - 18}px) scale(1.15)`, offset: 0.18 },
      { transform: `translate(${x1}px, ${y1}px) scale(${s})`, offset: 1 },
    ], { duration: 620, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" });
    return anim.finished.catch(() => {}).then(() => el.remove());
  }

  function LetterWin(main) {
    const g = G();
    if (!g.won) { g.won = true; addXp(20); save(); }
    const acc = g.answered ? Math.round((g.correct / g.answered) * 100) : 100;
    main.className = "result";
    main.innerHTML = `
      <div class="emoji">🏆</div>
      <h2>${esc(t("winTitle"))}</h2>
      <p>${esc(t("winText"))}</p>
      <div class="result-stats">
        <div class="rstat" style="border-color:var(--green)"><b style="background:var(--green)">${esc(t("accuracy"))}</b><span>${acc}%</span></div>
        <div class="rstat" style="border-color:var(--gold)"><b style="background:var(--gold)">XP</b><span>+${33 * 2 + 20}</span></div>
      </div>
      <button class="btn" data-keep>${esc(t("keepPracticing"))}</button>
      <button class="btn ghost" data-again>↺ ${esc(t("playAgain"))}</button>`;
    document.onkeydown = null;
    main.querySelector("[data-keep]").onclick = () => render(LettersApp);
    main.querySelector("[data-again]").onclick = () => { S.letters = newLetterGame(g.order, g.dir); save(); render(LettersApp); };
  }

  // ================================================================ READER app
  function ReaderList() {
    const levels = [...new Set(READER.map((r) => r.level))];
    $app.innerHTML = header() + `
      <main class="sheet">
        <p class="muted">${esc(t("readerIntro"))}</p>
        ${levels.map((lv) => `
          <h3 class="level-h">${esc(t("level", { n: lv }))}</h3>
          <div class="text-list">
            ${READER.filter((r) => r.level === lv).map((r) => {
              const [ka, en, fr] = r.title.split("|").map(trim);
              return `<button class="text-card" data-text="${r.id}">
                <span class="ka tc-ka">${esc(ka)}</span>
                <span class="tc-tr">${esc(S.lang === "fr" ? fr : en)}</span>
                ${S.read[r.id] ? `<span class="tc-done">${esc(t("readDone"))}</span>` : ""}
              </button>`;
            }).join("")}
          </div>`).join("")}
      </main>`;
    bindHeader();
    $app.onclick = (e) => { const c = e.target.closest("[data-text]"); if (c) render(ReaderText, c.dataset.text); };
  }

  function glossOf(word) {
    const g = GLOSS_MAP[word] || GLOSS_MAP[word.replace(/-/g, "")];
    return { tr: translit(word), mean: g ? (S.lang === "fr" ? g.fr : g.en) : "—" };
  }

  function ReaderText(id) {
    const text = READER.find((r) => r.id === id);
    const [tka, ten, tfr] = text.title.split("|").map(trim);
    const lines = text.body.split("\n").map(trim).filter(Boolean).map((l) => { const [ka, en, fr] = l.split("|").map(trim); return { ka, en, fr }; });
    const wordHtml = (tok) => {
      const m = tok.match(/^([^ა-ჿ]*)([ა-ჿ-]*[ა-ჿ])?([^ა-ჿ]*)$/);
      if (!m || !m[2]) return esc(tok);
      return `<span class="w" data-w="${esc(m[2])}"><span class="wk">${esc(m[1])}<span class="wc">${esc(m[2])}</span>${esc(m[3])}</span>${S.readerTr ? `<span class="wt">${esc(translit(m[2]))}</span>` : ""}</span>`;
    };
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-back>←</button><div class="brand ka" style="font-size:18px">${esc(tka)}</div><div style="width:38px"></div></header>
      <main class="reader">
        <div class="reader-sub muted">${esc(S.lang === "fr" ? tfr : ten)}</div>
        <div class="reader-toggles">
          <button class="pill ${S.readerTr ? "on" : ""}" data-rt="readerTr">abc ${esc(t("showTr"))}</button>
          <button class="pill ${S.readerTrans ? "on" : ""}" data-rt="readerTrans">${S.lang === "fr" ? "🇫🇷" : "🇬🇧"} ${esc(t("showTrans"))}</button>
        </div>
        <p class="muted" style="font-size:14px;margin:0">${esc(t("tapWord"))}</p>
        <div class="reader-text ${S.readerTr ? "with-tr" : ""}">
          ${lines.map((l) => `<p class="rline">${speakBtn(l.ka)}<span class="ka">${l.ka.split(/\s+/).map(wordHtml).join(" ")}</span>${S.readerTrans ? `<span class="rtrans">${esc(S.lang === "fr" ? l.fr : l.en)}</span>` : ""}</p>`).join("")}
        </div>
        <button class="btn" data-finish>${esc(S.read[id] ? t("readAgain") + " ✓" : t("doneReading"))}</button>
      </main>
      <div class="wsheet" hidden></div>`;
    const sheet = $app.querySelector(".wsheet");
    $app.onclick = (e) => {
      if (e.target.closest("[data-back]")) return render(ReaderList);
      const sp = e.target.closest("[data-speak]");
      if (sp) return speak(sp.dataset.speak);
      const rt = e.target.closest("[data-rt]");
      if (rt) { S[rt.dataset.rt] = !S[rt.dataset.rt]; save(); const y = window.scrollY; ReaderText(id); window.scrollTo(0, y); return; }
      const w = e.target.closest(".w");
      if (w) {
        $app.querySelectorAll(".w.sel").forEach((x) => x.classList.remove("sel"));
        w.classList.add("sel");
        const g = glossOf(w.dataset.w);
        sheet.hidden = false;
        sheet.innerHTML = `<button class="icon-btn wclose" data-close>✕</button>
          <div class="ka ws-ka">${esc(w.dataset.w)}</div><div class="ws-tr">${esc(g.tr)}</div><div class="ws-mean">${esc(g.mean)}</div>${speakBtn(w.dataset.w)}`;
        speak(w.dataset.w);
        return;
      }
      if (e.target.closest("[data-close]") || (!e.target.closest(".wsheet") && !sheet.hidden)) {
        sheet.hidden = true; $app.querySelectorAll(".w.sel").forEach((x) => x.classList.remove("sel"));
      }
      if (e.target.closest("[data-finish]")) {
        const first = !S.read[id];
        S.read[id] = true;
        const { goalHit } = addXp(first ? 10 : 3);
        resultScreen({ emoji: "📖", title: tka, goalHit, stats: [["XP", "+" + (first ? 10 : 3), "var(--gold)"]], onDone: () => render(ReaderList) });
      }
    };
    document.onkeydown = (ev) => { if (ev.key === "Escape") { if (!sheet.hidden) sheet.hidden = true; else render(ReaderList); } };
  }

  // ================================================================ PHRASEBOOK app
  const PHRASE_CATS = [];
  for (const raw of PHRASES.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("##")) {
      const [icon, en, fr] = line.slice(2).split("|").map(trim);
      PHRASE_CATS.push({ icon, title: { en, fr }, items: [] });
    } else {
      const [ka, en, fr] = line.split("|").map(trim);
      PHRASE_CATS[PHRASE_CATS.length - 1].items.push({ ka, en, fr });
    }
  }

  // Reader-friendly pronunciation, split into syllables: გამარჯობა → ga-mar-djo-ba (FR) / ga-mar-jo-ba (EN)
  const VOWELS = new Set([..."აეიოუ"]);
  const PRON = {
    en: { ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i", კ: "k", ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s", ტ: "t", უ: "oo", ფ: "p", ქ: "k", ღ: "gh", ყ: "q", შ: "sh", ჩ: "ch", ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h" },
    fr: { ა: "a", ბ: "b", გ: "g", დ: "d", ე: "é", ვ: "v", ზ: "z", თ: "t", ი: "i", კ: "k", ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "j", რ: "r", ს: "s", ტ: "t", უ: "ou", ფ: "p", ქ: "k", ღ: "r", ყ: "q", შ: "ch", ჩ: "tch", ც: "ts", ძ: "dz", წ: "ts", ჭ: "tch", ხ: "kh", ჯ: "dj", ჰ: "h" },
  };
  // Sounds that don't exist in English/French: shown in colour, explained on tap.
  const SPECIAL = { ყ: "snd_q", ხ: "snd_kh", ღ: "snd_gh" };
  function pronounceHtml(text) {
    const map = PRON[S.lang] || PRON.en;
    const used = new Set();
    const html = text.split(/([ა-ჿ]+)/).map((chunk, ci) => {
      if (ci % 2 === 0) return esc(chunk);
      return syllables(chunk).map((s) => {
        const L = [...s];
        return L.map((c, i) => {
          const out = S.lang === "fr" && c === "გ" && (L[i + 1] === "ე" || L[i + 1] === "ი") ? "gu" : map[c] || c;
          if (SPECIAL[c]) { used.add(c); return `<b class="snd">${esc(out)}</b>`; }
          return esc(out);
        }).join("");
      }).join("-");
    }).join("");
    return { html, used: [...used] };
  }
  const soundLegend = (used) => used.map((c) => `<div class="snd-row"><b class="snd">${esc(PRON[S.lang][c])}</b> ${esc(t(SPECIAL[c]))}</div>`).join("");
  function syllables(word) {
    const L = [...word], vi = [];
    L.forEach((c, i) => { if (VOWELS.has(c)) vi.push(i); });
    if (vi.length < 2) return [word];
    const cuts = [];
    for (let k = 0; k < vi.length - 1; k++) { const a = vi[k], b = vi[k + 1]; cuts.push(b - a - 1 === 0 ? b : b - 1); }
    const out = []; let start = 0;
    for (const c of cuts) { out.push(L.slice(start, c).join("")); start = c; }
    out.push(L.slice(start).join(""));
    return out;
  }
  function pronounce(text) {
    const map = PRON[S.lang] || PRON.en;
    return text.replace(/[ა-ჿ]+/g, (w) => syllables(w).map((s) => {
      const L = [...s];
      return L.map((c, i) => (S.lang === "fr" && c === "გ" && (L[i + 1] === "ე" || L[i + 1] === "ი") ? "gu" : map[c] || c)).join("");
    }).join("-"));
  }

  function Phrasebook() {
    let i = 0;
    $app.innerHTML = header() + `
      <main class="sheet phr">
        <p class="muted" style="margin:0">${esc(t("phrasesIntro"))}</p>
        <div class="tips">${t("pronTips")}${soundLegend(Object.keys(SPECIAL))}</div>
        <div class="phr-tools">
          <input class="search" type="search" placeholder="${esc(t("searchPh"))}" autocomplete="off" />
          <button class="btn ghost" data-print>🖨️ ${esc(t("print"))}</button>
        </div>
        <nav class="chips">${PHRASE_CATS.map((c, ci) => `<button data-cat="${ci}">${c.icon} ${esc(loc(c.title).replace(/\s*\(.*\)/, ""))}</button>`).join("")}</nav>
        ${PHRASE_CATS.map((c, ci) => `
          <section class="phr-sec" id="cat-${ci}">
            <h3>${c.icon} ${esc(loc(c.title))}</h3>
            <div class="phr-list">
              ${c.items.map((p) => `<button class="phr-card" data-p="${i++}" data-search="${esc((p.en + " " + p.fr + " " + p.ka + " " + translit(p.ka)).toLowerCase())}">
                <span class="phr-mean">${esc(p[S.lang])}</span>
                <span class="phr-pron">🗣️ ${pronounceHtml(p.ka).html}</span>
                <span class="ka phr-ka">${esc(p.ka)}</span>
              </button>`).join("")}
            </div>
          </section>`).join("")}
        <p class="muted phr-empty" hidden>${esc(t("noResults"))}</p>
      </main>`;
    bindHeader();
    const flat = PHRASE_CATS.flatMap((c) => c.items);
    const search = $app.querySelector(".search");
    search.oninput = () => {
      const qy = search.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      let any = false;
      $app.querySelectorAll(".phr-sec").forEach((sec) => {
        let n = 0;
        sec.querySelectorAll(".phr-card").forEach((c) => {
          const hit = !qy || c.dataset.search.normalize("NFD").replace(/[̀-ͯ]/g, "").includes(qy);
          c.hidden = !hit; if (hit) n++;
        });
        sec.hidden = n === 0; if (n) any = true;
      });
      $app.querySelector(".phr-empty").hidden = any;
      $app.querySelector(".chips").hidden = !!qy;
    };
    $app.onclick = (e) => {
      const card = e.target.closest("[data-p]");
      if (card) return showPhrase(flat[+card.dataset.p]);
      const cat = e.target.closest("[data-cat]");
      if (cat) return $app.querySelector("#cat-" + cat.dataset.cat).scrollIntoView({ behavior: "smooth", block: "start" });
      if (e.target.closest("[data-print]")) window.print();
    };
  }

  // Full-screen card to show a Georgian speaker.
  function showPhrase(p) {
    const pr = pronounceHtml(p.ka);
    const ov = document.createElement("div");
    ov.className = "show-big";
    ov.innerHTML = `
      <button class="icon-btn show-close" aria-label="${esc(t("close"))}">✕</button>
      <div class="ka show-ask">გთხოვთ, წაიკითხეთ:</div>
      <div class="ka show-ka">${esc(p.ka)}</div>
      <div class="show-pron">🗣️ ${pr.html}</div>
      <div class="show-mean">${esc(p[S.lang])}</div>
      ${pr.used.length ? `<div class="show-legend">${soundLegend(pr.used)}</div>` : ""}
      ${speakBtn(p.ka)}`;
    document.body.appendChild(ov);
    speak(p.ka);
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (ev) => { if (ev.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    ov.onclick = (e) => { const s = e.target.closest("[data-speak]"); if (s) return speak(s.dataset.speak); close(); };
  }

  // ================================================================ boot
  applyTheme();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  window.__kartuli = { WORDS, SENTS, UNITS, GLOSS_MAP, READER, translit }; // for debugging in the console
  render(isAuthed() ? appHome() : Login);
  cloudBoot();
})();
