/* Kartuli: a small Duolingo-style Georgian trainer. No build step, no dependencies. */
(() => {
  "use strict";

  // ---------------------------------------------------------------- access gate
  // Only a hash of the access code lives here. Note: this is a convenience lock for a
  // static site, not real security (anyone reading the source could bypass it).
  const CODE_HASH = "1p5fnmq30oy";
  const AUTH_KEY = "kartuli.auth";
  const STORE_KEY = "kartuli.v1";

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

  // ---------------------------------------------------------------- state
  const today = () => dayKey(new Date());
  function dayKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); }

  const defaults = { done: {}, xp: 0, streak: 0, lastDay: null, dayXp: 0, dayXpDate: null, goal: 30, showTr: true, unlockAll: false, words: {} };
  let S = load();
  function load() {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(STORE_KEY) || "{}")); }
    catch { return Object.assign({}, defaults); }
  }
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  function todayXp() { return S.dayXpDate === today() ? S.dayXp : 0; }
  function currentStreak() { return (S.lastDay === today() || S.lastDay === yesterday()) ? S.streak : 0; }
  function wordStat(k) { return S.words[k] || (S.words[k] = { seen: 0, right: 0, wrong: 0 }); }

  // ---------------------------------------------------------------- helpers
  const $app = document.getElementById("app");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (arr, n) => shuffle(arr).slice(0, n);
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const ALL_LESSONS = UNITS.flatMap((u) => u.lessons.map((l) => Object.assign({ unit: u }, l)));
  const LETTER = Object.fromEntries(ALPHABET.map((l) => [l.ka, l]));
  const tr = (s) => (S.showTr ? `<div class="tr">${esc(s)}</div>` : "");

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  }

  // Text-to-speech: only shown if the device has a Georgian voice.
  let kaVoice = null;
  function findVoice() {
    if (!("speechSynthesis" in window)) return;
    kaVoice = speechSynthesis.getVoices().find((v) => /^ka/i.test(v.lang)) || null;
  }
  if ("speechSynthesis" in window) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
  function speak(text) {
    if (!kaVoice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = kaVoice; u.lang = kaVoice.lang; u.rate = 0.85;
    speechSynthesis.speak(u);
  }
  const speakBtn = (text) => (kaVoice ? `<button class="speak" data-speak="${esc(text)}" aria-label="Listen">🔊</button>` : "");

  // Answer normalisation for typed English.
  function normEn(s) {
    return " " + s.toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/\bi'm\b/g, "i am").replace(/\bdon't\b/g, "do not").replace(/\bit's\b/g, "it is")
      .replace(/\bwhat's\b/g, "what is").replace(/\bwhere's\b/g, "where is").replace(/\bhe's\b/g, "he is")
      .replace(/\bshe's\b/g, "she is").replace(/\byou're\b/g, "you are")
      .replace(/[^a-z0-9 /]+/g, " ")
      .replace(/\s+/g, " ").trim() + " ";
  }
  const stripArticles = (s) => s.replace(/ (the|a|an) /g, " ").replace(/\s+/g, " ").trim();
  const normKa = (s) => s.replace(/[.,!?¿;:"'«»„“”-]/g, "").replace(/\s+/g, " ").trim();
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
  // Returns "ok", "typo" or false
  function checkTyped(input, answers) {
    const got = stripArticles(normEn(input));
    if (!got) return false;
    let best = Infinity;
    for (const a of answers) {
      for (const variant of a.split("/").map((x) => x.trim()).concat([a])) {
        const want = stripArticles(normEn(variant));
        if (got === want) return "ok";
        best = Math.min(best, lev(got, want) / Math.max(4, want.length));
      }
    }
    return best <= 0.2 ? "typo" : false;
  }

  // ---------------------------------------------------------------- routing
  function render(view, ...args) {
    window.scrollTo(0, 0);
    document.onkeydown = null;
    view(...args);
  }

  // ---------------------------------------------------------------- login
  function Login() {
    $app.innerHTML = `
      <form class="login" autocomplete="off">
        <div class="logo ka">ქ</div>
        <h1>Kartuli</h1>
        <p>Learn Georgian, one bite at a time.</p>
        <input type="password" placeholder="Access code" autocapitalize="none" autocorrect="off" spellcheck="false" />
        <button class="btn" type="submit">Enter</button>
        <div class="err"></div>
      </form>`;
    const form = $app.querySelector("form"), input = form.querySelector("input"), err = form.querySelector(".err");
    input.focus();
    form.onsubmit = (e) => {
      e.preventDefault();
      if (codeOk(input.value)) {
        localStorage.setItem(AUTH_KEY, CODE_HASH);
        render(Home);
      } else {
        err.textContent = "Wrong code";
        form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
        input.select();
      }
    };
  }

  // ---------------------------------------------------------------- home
  function isDone(id) { return (S.done[id] || 0) > 0; }
  function isUnlocked(idx) { return S.unlockAll || idx === 0 || isDone(ALL_LESSONS[idx - 1].id) || isDone(ALL_LESSONS[idx].id); }

  function Home() {
    const xpToday = todayXp(), pct = Math.min(100, Math.round((xpToday / S.goal) * 100));
    const firstOpen = ALL_LESSONS.findIndex((l, i) => isUnlocked(i) && !isDone(l.id));
    const seenWords = Object.keys(S.words).filter((k) => S.words[k].seen > 0 && WORDS[k]);
    let idx = 0;
    const units = UNITS.map((u, ui) => {
      const nodes = u.lessons.map((l, li) => {
        const i = idx++, unlocked = isUnlocked(i), crowns = S.done[l.id] || 0;
        const offset = Math.round(Math.sin((li + ui) * 1.3) * 70);
        const cls = !unlocked ? "locked" : i === firstOpen ? "current" : "";
        const icon = !unlocked ? "🔒" : crowns >= 5 ? "👑" : l.icon;
        return `<div class="node-wrap" style="transform:translateX(${offset}px)">
          <button class="node ${cls} ${/^[ა-ჰ]$/.test(icon) ? "ka" : ""}" style="--unit:${u.color}" data-lesson="${l.id}" ${unlocked ? "" : "disabled"}>${esc(icon)}</button>
          <div class="crowns">${crowns ? "★".repeat(Math.min(crowns, 5)) : ""}</div>
          <div class="node-label">${esc(l.title)}</div>
        </div>`;
      }).join("");
      return `<section>
        <div class="unit-head" style="background:${u.color}">
          <small>Unit ${ui + 1}</small><h2>${esc(u.title)}</h2><p>${esc(u.desc)}</p>
        </div>
        <div class="path">${nodes}</div>
      </section>`;
    }).join("");

    $app.innerHTML = `
      <header class="topbar">
        <div class="brand ka">ქართული</div>
        <div class="stats">
          <span class="stat streak" title="Day streak">🔥 ${currentStreak()}</span>
          <span class="stat xp" title="Total XP">⚡ ${S.xp}</span>
        </div>
        <div style="display:flex;gap:4px">
          <button class="icon-btn" data-go="alphabet" title="Alphabet">🔤</button>
          <button class="icon-btn" data-go="settings" title="Settings">⚙️</button>
        </div>
      </header>
      <main class="home">
        <div class="daily">
          <div class="row"><span>Daily goal</span><span>${xpToday} / ${S.goal} XP</span></div>
          <div class="bar"><div style="width:${pct}%"></div></div>
        </div>
        ${seenWords.length >= 4 ? `
        <div class="practice-card">
          <div style="font-size:34px">🏋️</div>
          <div class="txt"><b>Practice</b><span>Review ${seenWords.length} words you've learned, focusing on mistakes</span></div>
          <button class="btn" data-go="practice">Start</button>
        </div>` : ""}
        ${units}
      </main>`;

    $app.onclick = (e) => {
      const node = e.target.closest("[data-lesson]");
      if (node && !node.disabled) return render(Lesson, ALL_LESSONS.find((l) => l.id === node.dataset.lesson));
      const go = e.target.closest("[data-go]");
      if (!go) return;
      if (go.dataset.go === "alphabet") render(AlphabetSheet);
      if (go.dataset.go === "settings") render(Settings);
      if (go.dataset.go === "practice") render(Lesson, null);
    };
    const cur = $app.querySelector(".node.current");
    if (cur) setTimeout(() => cur.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
  }

  // ---------------------------------------------------------------- alphabet sheet
  function AlphabetSheet() {
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-back>←</button><div class="brand">Alphabet</div><div style="width:38px"></div></header>
      <main class="sheet">
        <p class="muted">Mkhedruli has 33 letters, no capitals, and each letter always makes the same sound. An apostrophe (k', p', t', ts', ch', q') marks an <b>ejective</b>: a sharp, popping sound made with no puff of air.</p>
        <div class="alpha-grid">
          ${ALPHABET.map((l) => `<button class="alpha-cell" data-speak="${esc(l.ka)}" title="${esc(l.hint)}"><span class="ka">${l.ka}</span><small>${esc(l.tr)}</small></button>`).join("")}
        </div>
        <p class="muted" style="font-size:14px">Tap a letter to see how it sounds.</p>
        <div id="hint" class="settings-row" style="display:none"></div>
      </main>`;
    $app.onclick = (e) => {
      if (e.target.closest("[data-back]")) return render(Home);
      const cell = e.target.closest(".alpha-cell");
      if (cell) {
        const l = LETTER[cell.dataset.speak];
        const h = document.getElementById("hint");
        h.style.display = "flex";
        h.innerHTML = `<span class="ka" style="font-size:40px">${l.ka}</span><span style="flex:1"><b>${esc(l.tr)}</b><br><span class="muted">${esc(l.hint)}</span></span>`;
        speak(l.ka);
      }
    };
  }

  // ---------------------------------------------------------------- settings
  function Settings() {
    const goals = [10, 20, 30, 50];
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-back>←</button><div class="brand">Settings</div><div style="width:38px"></div></header>
      <main class="sheet">
        <div class="settings-row"><span>Show transliteration <span class="muted">(gamarjoba)</span></span><button class="switch ${S.showTr ? "on" : ""}" data-toggle="showTr"></button></div>
        <div class="settings-row"><span>Unlock all lessons</span><button class="switch ${S.unlockAll ? "on" : ""}" data-toggle="unlockAll"></button></div>
        <div class="settings-row"><span>Daily goal</span>
          <span style="display:flex;gap:6px">${goals.map((g) => `<button class="tile" data-goal="${g}" style="${S.goal === g ? "border-color:var(--green);color:var(--green);font-weight:700" : ""}">${g}</button>`).join("")}</span>
        </div>
        <div class="settings-row"><span>Georgian voice</span><span class="muted">${kaVoice ? esc(kaVoice.name) : "Not available on this device"}</span></div>
        <button class="btn ghost" data-act="logout">Log out</button>
        <button class="btn red" data-act="reset">Reset all progress</button>
        <p class="muted" style="font-size:13px;text-align:center">Progress is saved on this device only.</p>
      </main>`;
    $app.onclick = (e) => {
      if (e.target.closest("[data-back]")) return render(Home);
      const t = e.target.closest("[data-toggle]");
      if (t) { S[t.dataset.toggle] = !S[t.dataset.toggle]; save(); return Settings(); }
      const g = e.target.closest("[data-goal]");
      if (g) { S.goal = +g.dataset.goal; save(); return Settings(); }
      const a = e.target.closest("[data-act]");
      if (!a) return;
      if (a.dataset.act === "logout") { localStorage.removeItem(AUTH_KEY); render(Login); }
      if (a.dataset.act === "reset" && confirm("Erase all progress, XP and streak?")) { S = Object.assign({}, defaults, { goal: S.goal, showTr: S.showTr }); save(); toast("Progress reset"); render(Home); }
    };
  }

  // ---------------------------------------------------------------- exercise builders
  const wordKeysBefore = (lessonId) => {
    const out = [];
    for (const l of ALL_LESSONS) { if (l.id === lessonId) break; if (l.words) out.push(...l.words); }
    return out;
  };
  const ALL_WORD_KEYS = Object.keys(WORDS);

  function distractorWords(exclude, n, prefer = []) {
    const ex = new Set(exclude);
    const used = new Set(exclude.map((k) => WORDS[k].en));
    const out = [];
    for (const k of shuffle(prefer).concat(shuffle(ALL_WORD_KEYS))) {
      if (ex.has(k) || used.has(WORDS[k].en)) continue;
      out.push(k); used.add(WORDS[k].en); ex.add(k);
      if (out.length >= n) break;
    }
    return out;
  }

  const ex = {
    introWord: (k) => ({ kind: "introWord", key: k }),
    introLetter: (ka) => ({ kind: "introLetter", ka }),
    kaToEn: (k, pool) => ({ kind: "choice", key: k, dir: "kaEn", options: shuffle([k, ...distractorWords([k], 3, pool)]) }),
    enToKa: (k, pool) => ({ kind: "choice", key: k, dir: "enKa", options: shuffle([k, ...distractorWords([k], 3, pool)]) }),
    type: (k) => ({ kind: "type", key: k }),
    match: (keys) => ({ kind: "match", keys: pick(keys, Math.min(5, keys.length)) }),
    bank: (sKey, dir) => ({ kind: "bank", sKey, dir }),
    letterToSound: (ka, pool) => ({ kind: "letter", ka, dir: "toSound", options: shuffle([ka, ...pick(pool.filter((x) => x !== ka && LETTER[x].tr !== LETTER[ka].tr), 3)]) }),
    soundToLetter: (ka, pool) => ({ kind: "letter", ka, dir: "toLetter", options: shuffle([ka, ...pick(pool.filter((x) => x !== ka), 3)]) }),
    letterMatch: (letters) => ({ kind: "letterMatch", letters: pick(letters, Math.min(5, letters.length)) }),
    read: (k, others) => ({ kind: "read", key: k, options: shuffle([k, ...others]) }),
  };

  function buildAlphabetLesson(lesson) {
    const replay = isDone(lesson.id);
    const idx = UNITS[0].lessons.findIndex((l) => l.id === lesson.id);
    const known = UNITS[0].lessons.slice(0, idx + 1).flatMap((l) => l.letters);
    const L = lesson.letters;
    const pool = known.length >= 6 ? known : ALPHABET.map((l) => l.ka);
    const head = [], rest = [];
    for (const ka of L) {
      if (!replay) head.push(ex.introLetter(ka));
      head.push(ex.letterToSound(ka, pool));
    }
    rest.push(ex.letterMatch(L));
    for (const ka of pick(L, 5)) rest.push(ex.soundToLetter(ka, pool));
    // Reading practice: words spelled only with letters learned so far
    const knownSet = new Set(known);
    const readable = ALL_WORD_KEYS.filter((k) => [...WORDS[k].ka.replace(/[\s?.,!]/g, "")].every((c) => knownSet.has(c)));
    for (const k of pick(readable, 3)) {
      const others = pick(readable.filter((x) => x !== k && WORDS[x].tr !== WORDS[k].tr), 3);
      const fill = distractorWords([k, ...others], 3 - others.length);
      rest.push(ex.read(k, [...others, ...fill]));
    }
    if (idx > 0) for (const ka of pick(known.filter((x) => !L.includes(x)), 3)) rest.push(ex.letterToSound(ka, pool));
    return head.concat(shuffle(rest));
  }

  function buildWordLesson(lesson) {
    const replay = isDone(lesson.id);
    const words = lesson.words;
    const prior = wordKeysBefore(lesson.id);
    const review = (lesson.review || []).concat(pick(prior.filter((k) => !(lesson.review || []).includes(k)), 2));
    const pool = words.concat(review);
    const head = [], rest = [];
    words.forEach((k, i) => {
      if (!replay && !(wordStat(k).seen > 0)) head.push(ex.introWord(k));
      head.push(i % 2 ? ex.enToKa(k, pool) : ex.kaToEn(k, pool));
    });
    if (pool.length >= 4) rest.push(ex.match(pool));
    for (const k of words) if (Math.random() < 0.5) rest.push(ex.enToKa(k, pool));
    for (const k of pick(words, replay ? 3 : 2)) rest.push(ex.type(k));
    (lesson.sentences || []).forEach((s, i) => rest.push(ex.bank(s, (i + (replay ? 1 : 0)) % 2 ? "toEn" : "toKa")));
    for (const k of review) rest.push(Math.random() < 0.5 ? ex.kaToEn(k, pool) : ex.enToKa(k, pool));
    if (replay) for (const s of pick(lesson.sentences || [], 2)) rest.push(ex.bank(s, Math.random() < 0.5 ? "toEn" : "toKa"));
    return head.concat(shuffle(rest)).slice(0, 18);
  }

  function buildPractice() {
    const seen = Object.keys(S.words).filter((k) => S.words[k].seen > 0 && WORDS[k]);
    const weight = (k) => { const w = S.words[k]; return (w.wrong + 1) / (w.right + 1) + Math.random(); };
    const focus = seen.sort((a, b) => weight(b) - weight(a)).slice(0, 8);
    const out = [];
    focus.forEach((k, i) => out.push(i % 3 === 0 ? ex.type(k) : i % 3 === 1 ? ex.enToKa(k, seen) : ex.kaToEn(k, seen)));
    if (focus.length >= 4) out.push(ex.match(focus));
    const sents = ALL_LESSONS.filter((l) => isDone(l.id)).flatMap((l) => l.sentences || []);
    for (const s of pick([...new Set(sents)], 3)) out.push(ex.bank(s, Math.random() < 0.5 ? "toEn" : "toKa"));
    return shuffle(out);
  }

  // ---------------------------------------------------------------- lesson runner
  function Lesson(lesson) {
    const queue = lesson ? (lesson.type === "alphabet" ? buildAlphabetLesson(lesson) : buildWordLesson(lesson)) : buildPractice();
    const run = { lesson, queue, total: queue.length, doneCount: 0, mistakes: 0, answered: 0, start: Date.now(), wrongKeys: new Set() };
    nextExercise(run);
  }

  function lessonShell(run, inner) {
    const pct = Math.round((run.doneCount / run.total) * 100);
    $app.innerHTML = `
      <div class="lesson">
        <div class="lesson-top">
          <button class="icon-btn" data-quit aria-label="Quit">✕</button>
          <div class="bar"><div style="width:${pct}%"></div></div>
        </div>
        <div class="ex">${inner}</div>
        <div class="foot"><button class="btn" data-check disabled>Check</button></div>
      </div>`;
  }

  function nextExercise(run) {
    if (!run.queue.length) return finishLesson(run);
    const e = run.queue.shift();
    window.scrollTo(0, 0);
    const R = RENDERERS[e.kind];
    lessonShell(run, R.html(e));
    const foot = $app.querySelector(".foot");
    const checkBtn = foot.querySelector("[data-check]");
    const ctl = R.mount(e, $app.querySelector(".ex"), (ready) => { checkBtn.disabled = !ready; });

    const quit = () => { if (run.doneCount === 0 || confirm("Quit this lesson? Progress in it will be lost.")) render(Home); };
    $app.querySelector("[data-quit]").onclick = quit;
    $app.querySelector(".ex").addEventListener("click", (ev) => { const s = ev.target.closest("[data-speak]"); if (s) speak(s.dataset.speak); });

    let state = "answer";
    const proceed = () => { if (state === "feedback") nextExercise(run); };

    const doCheck = () => {
      if (state !== "answer" || checkBtn.disabled) return;
      const res = ctl.check();
      state = "feedback";
      run.answered += res.graded ? 1 : 0;
      if (res.ok) run.doneCount++;
      else { run.mistakes++; run.queue.push(e); }
      (res.keys || []).forEach((k) => {
        const w = wordStat(k);
        w.seen++;
        if (res.graded) { if (res.ok) w.right++; else { w.wrong++; run.wrongKeys.add(k); } }
      });
      if (res.ok && res.silent) return nextExercise(run);
      foot.className = "foot " + (res.ok ? "ok" : "bad");
      foot.innerHTML = `
        <div class="fb-title">${res.ok ? esc(res.title || rand(["Nice!", "Correct!", "Great job!", "Excellent!", "ყოჩაღ! (Well done!)"])) : "Not quite"}</div>
        ${res.body ? `<div class="fb-body">${res.body}</div>` : ""}
        <button class="btn ${res.ok ? "" : "red"}" data-next>Continue</button>`;
      foot.querySelector("[data-next]").onclick = proceed;
      foot.querySelector("[data-next]").focus({ preventScroll: true });
    };
    checkBtn.onclick = doCheck;
    if (ctl.autoCheck) ctl.autoCheck(doCheck);

    document.onkeydown = (ev) => {
      if (ev.key === "Escape") return quit();
      if (ev.key === "Enter" && !(ev.target.tagName === "TEXTAREA" && ev.shiftKey)) {
        ev.preventDefault();
        if (state === "answer") doCheck(); else proceed();
        return;
      }
      if (state === "answer" && ctl.key && ev.target.tagName !== "TEXTAREA" && ev.target.tagName !== "INPUT") ctl.key(ev);
    };
  }

  function finishLesson(run) {
    const perfect = run.mistakes === 0;
    const gained = (run.lesson ? 10 : 8) + (perfect ? 5 : 0);
    const t = today();
    if (S.lastDay !== t) { S.streak = S.lastDay === yesterday() ? S.streak + 1 : 1; S.lastDay = t; }
    if (S.dayXpDate !== t) { S.dayXp = 0; S.dayXpDate = t; }
    const before = S.dayXp;
    S.dayXp += gained; S.xp += gained;
    if (run.lesson) S.done[run.lesson.id] = Math.min(5, (S.done[run.lesson.id] || 0) + 1);
    save();
    const acc = run.answered ? Math.round(((run.answered - run.mistakes) / run.answered) * 100) : 100;
    const secs = Math.round((Date.now() - run.start) / 1000);
    const goalHit = before < S.goal && S.dayXp >= S.goal;
    $app.innerHTML = `
      <div class="result">
        <div class="emoji">${perfect ? "🏆" : "🎉"}</div>
        <h2>${run.lesson ? "Lesson complete!" : "Practice complete!"}</h2>
        ${goalHit ? `<p><b>Daily goal reached!</b> 🔥 ${currentStreak()} day streak</p>` : `<p class="muted">🔥 ${currentStreak()} day streak</p>`}
        <div class="result-stats">
          <div class="rstat" style="border-color:var(--gold)"><b style="background:var(--gold)">XP</b><span>+${gained}</span></div>
          <div class="rstat" style="border-color:var(--green)"><b style="background:var(--green)">Accuracy</b><span>${Math.max(0, acc)}%</span></div>
          <div class="rstat" style="border-color:var(--blue)"><b style="background:var(--blue)">Time</b><span>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</span></div>
        </div>
        <button class="btn" data-home style="margin-top:12px">Continue</button>
      </div>`;
    const go = () => render(Home);
    $app.querySelector("[data-home]").onclick = go;
    document.onkeydown = (ev) => { if (ev.key === "Enter") go(); };
  }

  // ---------------------------------------------------------------- renderers
  // Each renderer: html(e) -> string; mount(e, root, setReady) -> { check(): result, key?(ev), autoCheck?(fn) }
  // result: { ok, graded, keys, body, title, silent }
  const answerLine = (w) => `<span class="ka">${esc(w.ka)}</span> <span class="tr">${S.showTr ? "(" + esc(w.tr) + ")" : ""}</span> = ${esc(w.en)}`;
  const noteLine = (w) => (w.note ? `<div class="tr" style="margin-top:4px">💡 ${esc(w.note)}</div>` : "");

  function choiceControl(root, setReady, count) {
    let sel = -1;
    const btns = [...root.querySelectorAll(".choice")];
    const choose = (i) => { sel = i; btns.forEach((b, j) => b.classList.toggle("sel", j === i)); setReady(true); };
    btns.forEach((b, i) => (b.onclick = () => choose(i)));
    return {
      get sel() { return sel; },
      btns,
      key(ev) { const n = parseInt(ev.key, 10); if (n >= 1 && n <= count) choose(n - 1); },
      mark(correctIdx) { btns.forEach((b, j) => { b.disabled = true; if (j === correctIdx) b.classList.add("ok"); else if (j === sel) b.classList.add("bad"); b.classList.remove("sel"); }); },
    };
  }

  const RENDERERS = {
    introWord: {
      html(e) {
        const w = WORDS[e.key];
        return `<h3>New word</h3>
          <div class="newword">
            <span class="badge">NEW</span>
            <div class="ka">${esc(w.ka)}</div>
            <div class="tr">${esc(w.tr)}</div>
            <div class="en">${esc(w.en)}</div>
            ${w.note ? `<div class="note">💡 ${esc(w.note)}</div>` : ""}
            ${speakBtn(w.ka)}
          </div>`;
      },
      mount(e, root, setReady) {
        setReady(true);
        speak(WORDS[e.key].ka);
        const btn = $app.querySelector("[data-check]"); btn.textContent = "Got it";
        return { check: () => ({ ok: true, graded: false, keys: [e.key], silent: true }) };
      },
    },

    introLetter: {
      html(e) {
        const l = LETTER[e.ka];
        return `<h3>New letter</h3>
          <div class="newword">
            <span class="badge">NEW</span>
            <div class="ka" style="font-size:96px;line-height:1.1">${l.ka}</div>
            <div class="en">${esc(l.tr)}</div>
            <div class="note">${esc(l.hint)}</div>
            ${speakBtn(l.ka)}
          </div>`;
      },
      mount(e, root, setReady) {
        setReady(true); speak(e.ka);
        $app.querySelector("[data-check]").textContent = "Got it";
        return { check: () => ({ ok: true, graded: false, silent: true }) };
      },
    },

    choice: {
      html(e) {
        const w = WORDS[e.key];
        if (e.dir === "kaEn") {
          return `<h3>What does this mean?</h3>
            <div class="prompt">${speakBtn(w.ka)}<div><div class="big ka">${esc(w.ka)}</div>${tr(w.tr)}</div></div>
            <div class="choices">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span>${esc(WORDS[k].en)}</button>`).join("")}</div>`;
        }
        return `<h3>How do you say “${esc(w.en)}”?</h3>
          <div class="choices">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span><span><span class="ka">${esc(WORDS[k].ka)}</span>${S.showTr ? `<span class="sub">${esc(WORDS[k].tr)}</span>` : ""}</span></button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        if (e.dir === "kaEn") speak(WORDS[e.key].ka);
        const c = choiceControl(root, setReady, e.options.length);
        const correct = e.options.indexOf(e.key);
        return {
          key: c.key,
          check() {
            const ok = c.sel === correct;
            c.mark(correct);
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
        return `<h3>Type this in English</h3>
          <div class="prompt">${speakBtn(w.ka)}<div><div class="big ka">${esc(w.ka)}</div>${tr(w.tr)}</div></div>
          <textarea class="type-input" placeholder="Type in English" autocapitalize="none" autocomplete="off" spellcheck="false"></textarea>`;
      },
      mount(e, root, setReady) {
        const ta = root.querySelector("textarea");
        const w = WORDS[e.key];
        speak(w.ka);
        ta.oninput = () => setReady(ta.value.trim().length > 0);
        setTimeout(() => ta.focus({ preventScroll: true }), 50);
        return {
          check() {
            ta.disabled = true;
            const r = checkTyped(ta.value, [w.en, ...(w.alt || [])]);
            return {
              ok: !!r, graded: true, keys: [e.key],
              title: r === "typo" ? "Correct, watch the spelling!" : null,
              body: answerLine(w) + noteLine(w),
            };
          },
        };
      },
    },

    match: {
      html(e) {
        const left = shuffle(e.keys), right = shuffle(e.keys);
        e._left = left; e._right = right;
        return `<h3>Tap the matching pairs</h3>
          <div class="match">
            ${left.map((k, i) => `<button class="choice" data-side="l" data-k="${k}" style="grid-column:1;grid-row:${i + 1}"><span class="ka">${esc(WORDS[k].ka)}</span></button>`).join("")}
            ${right.map((k, i) => `<button class="choice" data-side="r" data-k="${k}" style="grid-column:2;grid-row:${i + 1}">${esc(WORDS[k].en)}</button>`).join("")}
          </div>`;
      },
      mount(e, root, setReady) { return pairMatcher(e.keys, root, setReady, (k) => speak(WORDS[k].ka)); },
    },

    letterMatch: {
      html(e) {
        const left = shuffle(e.letters), right = shuffle(e.letters);
        return `<h3>Match letters to sounds</h3>
          <div class="match">
            ${left.map((k, i) => `<button class="choice" data-side="l" data-k="${k}" style="grid-column:1;grid-row:${i + 1}"><span class="ka" style="font-size:28px">${k}</span></button>`).join("")}
            ${right.map((k, i) => `<button class="choice" data-side="r" data-k="${k}" style="grid-column:2;grid-row:${i + 1}">${esc(LETTER[k].tr)}</button>`).join("")}
          </div>`;
      },
      mount(e, root, setReady) { return pairMatcher(e.letters, root, setReady, (k) => speak(k)); },
    },

    letter: {
      html(e) {
        const l = LETTER[e.ka];
        if (e.dir === "toSound") {
          return `<h3>What sound does this letter make?</h3>
            <div class="letter-card ka">${l.ka}</div>
            <div class="choices grid2">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span>${esc(LETTER[k].tr)}</button>`).join("")}</div>`;
        }
        return `<h3>Which letter makes the sound “${esc(l.tr)}”?</h3>
          <div class="choices grid2">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span><span class="ka" style="font-size:40px">${k}</span></button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        const c = choiceControl(root, setReady, e.options.length);
        const correct = e.options.indexOf(e.ka);
        return {
          key: c.key,
          check() {
            const ok = c.sel === correct;
            c.mark(correct); speak(e.ka);
            const l = LETTER[e.ka];
            return { ok, graded: true, body: `<span class="ka">${l.ka}</span> = <b>${esc(l.tr)}</b> <span class="tr">· ${esc(l.hint)}</span>` };
          },
        };
      },
    },

    read: {
      html(e) {
        const w = WORDS[e.key];
        return `<h3>How do you read this word?</h3>
          <div class="prompt" style="justify-content:center"><div class="big ka" style="font-size:38px">${esc(w.ka)}</div></div>
          <div class="choices">${e.options.map((k, i) => `<button class="choice"><span class="k">${i + 1}</span>${esc(WORDS[k].tr)}</button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        const c = choiceControl(root, setReady, e.options.length);
        const correct = e.options.indexOf(e.key);
        return {
          key: c.key,
          check() {
            const ok = c.sel === correct;
            c.mark(correct); speak(WORDS[e.key].ka);
            const w = WORDS[e.key];
            return { ok, graded: true, title: ok ? "You can read Georgian!" : null, body: `<span class="ka">${esc(w.ka)}</span> = <b>${esc(w.tr)}</b>, which means “${esc(w.en)}”` };
          },
        };
      },
    },

    bank: {
      html(e) {
        const s = SENTENCES[e.sKey];
        let target, distract;
        if (e.dir === "toKa") {
          target = normKa(s.ka).split(" ");
          const set = new Set(target);
          distract = pick(ALL_WORD_KEYS.map((k) => WORDS[k].ka).filter((x) => !x.includes(" ") && !set.has(normKa(x))), 3).map(normKa);
        } else {
          target = s.en.replace(/[.,!?]/g, "").split(/\s+/);
          const set = new Set(target.map((x) => x.toLowerCase()));
          distract = pick(ALL_WORD_KEYS.map((k) => WORDS[k].en).filter((x) => /^[a-z]+$/i.test(x) && !set.has(x.toLowerCase())), 3);
        }
        e._tiles = shuffle(target.concat(distract));
        const isKa = e.dir === "toKa";
        const prompt = isKa
          ? `<div class="prompt"><div class="big" style="font-size:22px">${esc(s.en)}</div></div>`
          : `<div class="prompt">${speakBtn(s.ka)}<div><div class="big ka" style="font-size:22px">${esc(s.ka)}</div>${tr(s.tr)}</div></div>`;
        return `<h3>${isKa ? "Write this in Georgian" : "Translate this sentence"}</h3>
          ${prompt}
          <div class="answer-line"></div>
          <div class="bank">${e._tiles.map((t, i) => `<button class="tile ${isKa ? "ka" : ""}" data-i="${i}">${esc(t)}</button>`).join("")}</div>`;
      },
      mount(e, root, setReady) {
        const s = SENTENCES[e.sKey];
        if (e.dir === "toEn") speak(s.ka);
        const line = root.querySelector(".answer-line");
        const bankTiles = [...root.querySelectorAll(".bank .tile")];
        const chosen = [];
        const redraw = () => {
          line.innerHTML = chosen.map((i, pos) => `<button class="tile ${e.dir === "toKa" ? "ka" : ""}" data-pos="${pos}">${esc(e._tiles[i])}</button>`).join("");
          bankTiles.forEach((b, i) => b.classList.toggle("used", chosen.includes(i)));
          setReady(chosen.length > 0);
        };
        root.querySelector(".bank").onclick = (ev) => {
          const t = ev.target.closest(".tile"); if (!t || t.classList.contains("used")) return;
          chosen.push(+t.dataset.i);
          if (e.dir === "toKa") speak(e._tiles[+t.dataset.i]);
          redraw();
        };
        line.onclick = (ev) => { const t = ev.target.closest(".tile"); if (!t) return; chosen.splice(+t.dataset.pos, 1); redraw(); };
        return {
          key(ev) { if (ev.key === "Backspace" && chosen.length) { chosen.pop(); redraw(); } },
          check() {
            const got = chosen.map((i) => e._tiles[i]).join(" ");
            let ok;
            if (e.dir === "toKa") ok = normKa(got) === normKa(s.ka);
            else ok = [s.en, ...(s.alt || [])].some((a) => stripArticles(normEn(a)) === stripArticles(normEn(got)));
            root.querySelectorAll(".tile").forEach((t) => (t.disabled = true));
            speak(s.ka);
            return { ok, graded: true, body: `<span class="ka">${esc(s.ka)}</span>${S.showTr ? ` <span class="tr">(${esc(s.tr)})</span>` : ""}<br>${esc(s.en)}` };
          },
        };
      },
    },
  };

  function pairMatcher(keys, root, setReady, onLeft) {
    let selL = null, selR = null, found = 0, errors = 0, done;
    const clear = () => root.querySelectorAll(".choice.sel").forEach((b) => b.classList.remove("sel"));
    root.querySelector(".match").onclick = (ev) => {
      const b = ev.target.closest(".choice"); if (!b || b.classList.contains("done")) return;
      if (b.dataset.side === "l") { selL = b; onLeft(b.dataset.k); } else selR = b;
      root.querySelectorAll(`.choice[data-side="${b.dataset.side}"]`).forEach((x) => x.classList.toggle("sel", x === b));
      if (selL && selR) {
        const a = selL, c = selR; selL = selR = null; clear();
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
      check: () => ({ ok: true, graded: false, keys: WORDS[keys[0]] ? keys : [], title: errors ? "All matched!" : "Perfect matching!", silent: false }),
    };
  }

  // ---------------------------------------------------------------- boot
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  render(isAuthed() ? Home : Login);
})();
