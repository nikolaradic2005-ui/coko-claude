/* Brza provera čiste logike (bez React Native-a): npx tsx scripts/check-logic.ts */
import assert from 'node:assert/strict';
import { SEED_CARDS } from '../src/data/seed';
import { buildPlan, buildPrompt, extractJsonArray, parseCards } from '../src/lib/ai';
import {
  bumpWeight, computeStreak, dayKey, distribute, pickNext, unseenCount, updateSrs, isDue, MAX_W, MIN_W,
} from '../src/lib/logic';
import { DEFAULT_SETTINGS, DEFAULT_TOPICS, type AppState } from '../src/lib/types';

const state = (): AppState => ({
  cards: SEED_CARDS,
  progress: { seen: {}, liked: [], saved: [], skipped: [], weights: {}, watch: {}, srs: {}, served: 0, daily: {}, quiz: {} },
  topics: DEFAULT_TOPICS.map((name) => ({ name, enabled: true })),
  materials: [],
  settings: { ...DEFAULT_SETTINGS },
});

// seed: 30 kartica, 20 uci / 10 chill, sve učenje proveri:true
assert.equal(SEED_CARDS.length, 30);
assert.equal(SEED_CARDS.filter((c) => c.tag === 'uci').length, 20);
assert.equal(SEED_CARDS.filter((c) => c.tag === 'chill').length, 10);
assert.ok(SEED_CARDS.filter((c) => c.tag === 'uci').every((c) => c.proveri === true));
assert.equal(new Set(SEED_CARDS.map((c) => c.id)).size, 30);
for (const c of SEED_CARDS.filter((x) => x.tip === 'lekcija')) {
  const n = c.tekst.split(/\s+/).length;
  console.log('lekcija', c.id, n, 'reči');
  assert.ok(n >= 58 && n <= 95, `${c.id} ima ${n} reči`);
}
for (const c of SEED_CARDS.filter((x) => x.tip === 'kviz'))
  assert.ok(c.odgovori?.length === 4 && c.tacan! >= 0 && c.tacan! <= 3);
const topics = new Set(DEFAULT_TOPICS);
assert.ok(SEED_CARDS.filter((c) => c.tag === 'uci').every((c) => topics.has(c.tema)));

// težine
let w: Record<string, number> = {};
w = bumpWeight(w, 'A', 0.3); assert.equal(w.A, 1.3);
w = bumpWeight(w, 'A', 0.5); assert.equal(w.A, 1.8);
for (let i = 0; i < 30; i++) w = bumpWeight(w, 'A', 0.5); assert.equal(w.A, MAX_W);
for (let i = 0; i < 30; i++) w = bumpWeight(w, 'B', -0.3); assert.equal(w.B, MIN_W);

// raspodela
const d = distribute(20, { a: 1, b: 1, c: 2 });
assert.equal(Object.values(d).reduce((x, y) => x + y, 0), 20);
assert.deepEqual(d, { a: 5, b: 5, c: 10 });

// režimi
const s = state();
const draw = (mode: 'fokus' | 'mix' | 'chill', n: number) => {
  const st = state();
  const tags: string[] = [];
  for (let i = 0; i < n; i++) {
    const c = pickNext(st, mode, i, []);
    if (!c) break;
    tags.push(c.tag);
    st.progress.seen[c.id] = Date.now(); // ne ponavlja dok ima neviđenih
  }
  return tags;
};
assert.ok(draw('fokus', 20).every((t) => t === 'uci'));
assert.ok(draw('chill', 10).every((t) => t === 'chill'));
const mixed = draw('mix', 30);
console.log('mix uci udeo', mixed.filter((t) => t === 'uci').length / mixed.length);
// ponderisanje: tema sa težinom 3 vs 0.2
{
  const st = state();
  st.progress.weights = { Mucanje: 3, Afazija: 0.2 };
  const counts: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) {
    const c = pickNext(st, 'fokus', 0, [])!;
    counts[c.tema] = (counts[c.tema] ?? 0) + 1;
  }
  console.log('Mucanje', counts['Mucanje'], 'Afazija', counts['Afazija']);
  assert.ok(counts['Mucanje'] > counts['Afazija'] * 5);
}
// preskočene i isključene teme
{
  const st = state();
  st.topics = st.topics.map((t) => ({ ...t, enabled: t.name === 'Mucanje' }));
  for (let i = 0; i < 50; i++) assert.equal(pickNext(st, 'fokus', 0, [])!.tema, 'Mucanje');
  assert.equal(unseenCount(st, 'fokus'), 2);
  st.progress.skipped = st.cards.filter((c) => c.tema === 'Mucanje').map((c) => c.id);
  assert.equal(pickNext(st, 'fokus', 0, []), null);
}

// spaced repetition
{
  const now = 1_000_000;
  let e = updateSrs(undefined, false, 5, now)!;
  assert.deepEqual(e, { streak: 0, dueAtPos: 15, dueAt: null, mastered: false });
  assert.equal(isDue(e, 14, now), false);
  assert.equal(isDue(e, 15, now), true);
  e = updateSrs(e, true, 15, now)!; // 1. pogodak -> 1 dan
  assert.equal(e.streak, 1); assert.equal(e.dueAt, now + 86_400_000); assert.equal(isDue(e, 99, now), false);
  assert.equal(isDue(e, 99, now + 86_400_000), true);
  e = updateSrs(e, true, 20, now)!; // 2. pogodak -> 3 dana
  assert.equal(e.streak, 2); assert.equal(e.dueAt, now + 3 * 86_400_000);
  e = updateSrs(e, true, 30, now)!; // 3. -> savladano
  assert.equal(e.mastered, true); assert.equal(isDue(e, 999, now * 100), false);
  // greška resetuje
  e = updateSrs({ streak: 2, dueAtPos: null, dueAt: 5, mastered: false }, false, 40, now)!;
  assert.equal(e.streak, 0); assert.equal(e.dueAtPos, 50);
  // tačno bez prethodne greške ne zakazuje ništa
  assert.equal(updateSrs(undefined, true, 1, now), undefined);

  // kartica za ponavljanje ima prednost tek kad stigne
  const st = state();
  const quiz = SEED_CARDS.find((c) => c.tip === 'kviz')!;
  st.progress.srs[quiz.id] = { streak: 0, dueAtPos: 10, dueAt: null, mastered: false };
  assert.notEqual(pickNext(st, 'fokus', 9, [])?.id, quiz.id);
  assert.equal(pickNext(st, 'fokus', 10, [])!.id, quiz.id);
  assert.notEqual(pickNext(st, 'chill', 10, [])!.id, quiz.id); // tag nije dozvoljen u Chill režimu
}

// streak
{
  const base = new Date(2026, 5, 10);
  const daily: Record<string, number> = {};
  for (const off of [0, 1, 2, 4]) daily[dayKey(new Date(2026, 5, 10 - off))] = 12;
  assert.equal(computeStreak(daily, base), 3);
  daily[dayKey(base)] = 4; // danas još nije 10, niz se ne prekida
  assert.equal(computeStreak(daily, base), 2);
}

// plan + prompt
{
  const st = state();
  st.materials = [{ id: 'mat_1', naslov: 'Skripta', tema: 'Mucanje', tekst: 'x'.repeat(9000), createdAt: 1 }];
  const plan = buildPlan(st, 'mix');
  const learn = Object.values(plan.learn).reduce((a, b) => a + b, 0);
  const chill = Object.values(plan.chill).reduce((a, b) => a + b, 0);
  assert.equal(learn, 12); assert.equal(chill, 8);
  assert.equal(buildPlan(st, 'fokus').learn && Object.keys(buildPlan(st, 'fokus').chill).length, 0);
  assert.equal(Object.keys(buildPlan(st, 'chill').learn).length, 0);
  const { user } = buildPrompt(st, 'fokus', { materialId: 'mat_1', count: 10 });
  assert.ok(user.includes('MATERIJAL id=mat_1'));
  assert.ok(user.includes('"Mucanje": 10'));
  assert.ok(user.length < 20000);
}

// parsing
{
  const ctx = { learnTopics: ['Mucanje', 'Afazija'], materials: [{ id: 'mat_1', naslov: 'S', tema: 'Mucanje', tekst: '', createdAt: 1 }] };
  const good = {
    tip: 'kviz', tag: 'uci', tema: 'mucanje', naslov: 'Q', tekst: '', pitanje: 'Pitanje?',
    odgovori: ['a1', 'b1', 'c1', 'd1'], tacan: '2', objasnjenje: 'Zato.', materijal: 'mat_1',
  };
  const flash = { tip: 'flash', tema: 'Afazija', prednja: 'Pojam 😀', zadnja: 'Definicija', proveri: false };
  const bad1 = { tip: 'kviz', tema: 'Afazija', pitanje: 'x', odgovori: ['a', 'b'], tacan: 1 };
  const bad2 = { tip: 'nepoznat', tema: 'Afazija' };
  const chill = { tip: 'fitnes', tema: 'Ishrana', naslov: 'Voda', tekst: 'Pij vode tokom celog dana, bar dva litra uz obroke.' };
  const chillOdd = { tip: 'zanimljivost', tema: 'Nešto čudno', naslov: 'Z', tekst: 'Dovoljno dugačak tekst o nekoj zanimljivoj stvari iz sveta.' };
  const payload = [good, bad1, flash, bad2, chill, chillOdd];

  // 1) čist JSON
  let cards = parseCards(JSON.stringify(payload), ctx);
  assert.equal(cards.length, 4);
  const q = cards.find((c) => c.tip === 'kviz')!;
  assert.equal(q.tacan, 2); assert.equal(q.materijal, 'mat_1'); assert.equal(q.proveri, false); assert.equal(q.tema, 'Mucanje');
  const f = cards.find((c) => c.tip === 'flash')!;
  assert.equal(f.prednja, 'Pojam'); assert.equal(f.proveri, true); // bez materijala -> proveri:true
  assert.equal(cards.find((c) => c.tip === 'zanimljivost')!.tema, 'Psihologija'); // nepoznata chill tema -> podrazumevana
  assert.ok(cards.every((c) => c.izvor === 'ai'));
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);

  // 2) ograde + višak teksta
  cards = parseCards('Evo kartica:\n```json\n' + JSON.stringify(payload) + '\n```\nGotovo!', ctx);
  assert.equal(cards.length, 4);
  // 3) prekinut JSON (odseče se usred objekta) -> spašava kompletne objekte
  const cut = JSON.stringify(payload).slice(0, JSON.stringify(payload).length - 40);
  assert.ok(extractJsonArray(cut).length >= 3);
  assert.ok(parseCards(cut, ctx).length >= 2);
  // 4) smeće
  assert.equal(parseCards('nema ničeg', ctx).length, 0);
  assert.equal(parseCards('[1, "a", null]', ctx).length, 0);
  // zagrade u stringovima ne kvare skeniranje
  assert.equal(extractJsonArray('[{"a":"}{ ]"},{"b":2}').length, 2);
}
console.log('SVE PROVERE PROŠLE');
