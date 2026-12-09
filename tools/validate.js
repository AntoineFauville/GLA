// Content checker. Run:  node tools/validate.js
// Loads the data files the same way the browser does and reports problems.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.resolve(__dirname, "..");
const ctx = {};
vm.createContext(ctx);
for (const f of ["js/i18n.js", "js/alphabet.js", "js/course/course-1.js", "js/course/course-2.js", "js/course/course-3.js", "js/course/course-4.js", "js/reader-data.js", "js/phrases-data.js"]) {
  // const/let at top level don't attach to the context, so expose them explicitly
  vm.runInContext(fs.readFileSync(path.join(root, f), "utf8") + "\n;this.__x = { ...(this.__x||{}), " +
    ({ "js/i18n.js": "I18N", "js/alphabet.js": "ALPHABET", "js/reader-data.js": "READER, GLOSS", "js/phrases-data.js": "PHRASES" }[f] || "COURSE") + " };", ctx, { filename: f });
}
const { I18N, ALPHABET, COURSE, READER, GLOSS, PHRASES } = ctx.__x;
const problems = [];
const bad = (m) => problems.push(m);
const kaOk = (s) => /^[ა-ჿ\s?!.,:;„“"—\-()]+$/.test(s);
const alts = (s) => (s || "").split(";").map((x) => x.trim()).filter(Boolean);

// i18n keys match
for (const k of Object.keys(I18N.en)) if (!(k in I18N.fr)) bad(`i18n: fr missing "${k}"`);
for (const k of Object.keys(I18N.fr)) if (!(k in I18N.en)) bad(`i18n: en missing "${k}"`);

let lessons = 0, words = 0, sents = 0;
const wordIds = new Map(), kaWords = new Map();
for (const u of COURSE) {
  if (u.title.split("|").length !== 2) bad(`${u.id}: title needs "EN | FR"`);
  if (u.desc.split("|").length !== 2) bad(`${u.id}: desc needs "EN | FR"`);
  let lesson = null;
  u.body.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("//")) return;
    const where = `${u.id} line ${i}`;
    if (line[0] === "#") {
      const p = line.slice(1).split("|").map((x) => x.trim());
      if (p.length !== 3 || p.some((x) => !x)) bad(`${where}: lesson header needs "EN | FR | icon": ${line}`);
      lesson = { n: 0 }; lessons++; return;
    }
    if (!lesson) return bad(`${where}: content before first lesson header`);
    const s = line[0] === ">";
    const p = (s ? line.slice(1) : line).split("|").map((x) => x.trim());
    if (p.length < 3 || !p[0] || !alts(p[1]).length || !alts(p[2]).length) bad(`${where}: needs "ka | en | fr": ${line}`);
    if (!kaOk(p[0])) bad(`${where}: unexpected characters in Georgian "${p[0]}"`);
    if (/[ა-ჿ]/.test(p[1] + p[2])) bad(`${where}: Georgian inside translation: ${line}`);
    if (s) { sents++; return; }
    if (p.length === 4) bad(`${where}: note has EN but no FR`);
    words++;
    const id = p[0] + "#" + alts(p[1])[0];
    if (wordIds.has(id)) bad(`${where}: duplicate word ${id} (also ${wordIds.get(id)})`);
    wordIds.set(id, where);
    kaWords.set(p[0].replace(/[?!.,]/g, ""), true);
  });
}

// Reader glosses
const gloss = new Set(GLOSS.split("\n").map((l) => l.split("|")[0].trim()).filter(Boolean));
for (const l of GLOSS.split("\n").filter((x) => x.trim())) if (l.split("|").length !== 3) bad(`gloss: needs "ka | en | fr": ${l}`);
let tokens = 0;
const missing = new Set();
for (const r of READER) {
  if (r.title.split("|").length !== 3) bad(`reader ${r.id}: title needs "ka | en | fr"`);
  for (const line of r.body.split("\n").map((x) => x.trim()).filter(Boolean)) {
    const p = line.split("|").map((x) => x.trim());
    if (p.length !== 3 || p.some((x) => !x)) bad(`reader ${r.id}: needs "ka | en | fr": ${line}`);
    for (const tok of p[0].split(/\s+/)) {
      const w = tok.replace(/[^ა-ჿ-]/g, "").replace(/^-+|-+$/g, "");
      if (!w) continue;
      tokens++;
      if (!gloss.has(w) && !kaWords.has(w)) missing.add(w);
    }
  }
}
if (missing.size) bad(`reader: ${missing.size} words without a meaning: ${[...missing].join(" ")}`);

let phr = 0;
for (const l of PHRASES.split("\n").map((x) => x.trim()).filter(Boolean)) {
  const p = (l.startsWith("##") ? l.slice(2) : l).split("|").map((x) => x.trim());
  if (p.length !== 3 || p.some((x) => !x)) bad(`phrases: needs 3 fields: ${l}`);
  else if (!l.startsWith("##")) { phr++; if (!kaOk(p[0].replace("...", ""))) bad(`phrases: odd Georgian "${p[0]}"`); }
}
console.log(`Phrasebook: ${phr} phrases`);
console.log(`Course: ${COURSE.length + 1} units (incl. alphabet), ${lessons + 4} lessons, ${words} words, ${sents} sentences`);
console.log(`Reader: ${READER.length} texts, ${tokens} words, ${gloss.size} glossed forms`);
console.log(`Alphabet: ${ALPHABET.length} letters`);
if (problems.length) { console.log(`\n${problems.length} problem(s):`); problems.forEach((p) => console.log(" - " + p)); process.exitCode = 1; }
else console.log("\nNo problems found.");
