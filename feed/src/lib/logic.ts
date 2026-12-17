import type { AppState, Card, Mode, Progress, SrsEntry, Tag } from './types';

export const MIN_W = 0.2;
export const MAX_W = 3.0;
export const DAILY_GOAL = 10;
export const DWELL_SECONDS = 8;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const W_LIKE = 0.3;
export const W_SAVE = 0.5;
export const W_DWELL = 0.1;
export const W_SKIP = -0.3;

/* ------------------------- težine tema ------------------------- */

export function clampW(w: number): number {
  return Math.min(MAX_W, Math.max(MIN_W, Math.round(w * 100) / 100));
}

export function weightOf(weights: Record<string, number>, tema: string): number {
  return weights[tema] ?? 1;
}

export function bumpWeight(
  weights: Record<string, number>,
  tema: string,
  delta: number,
): Record<string, number> {
  return { ...weights, [tema]: clampW(weightOf(weights, tema) + delta) };
}

/* ------------------------- datum / streak ------------------------- */

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Koliko dana zaredom je odrađeno bar DAILY_GOAL kartica (današnji dan se ne kvari ako još nije gotov). */
export function computeStreak(daily: Record<string, number>, now: Date = new Date()): number {
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let streak = 0;
  if ((daily[dayKey(cursor)] ?? 0) >= DAILY_GOAL) streak++;
  cursor.setDate(cursor.getDate() - 1);
  while ((daily[dayKey(cursor)] ?? 0) >= DAILY_GOAL) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/* ------------------------- spaced repetition ------------------------- */

export const SRS_AFTER_CARDS = 10;
export const SRS_DAYS = [1, 3]; // posle prvog pogotka 1 dan, posle drugog 3 dana
export const SRS_MASTER_STREAK = 3;

export function updateSrs(
  prev: SrsEntry | undefined,
  correct: boolean,
  served: number,
  now: number,
): SrsEntry | undefined {
  if (!correct) {
    return { streak: 0, dueAtPos: served + SRS_AFTER_CARDS, dueAt: null, mastered: false };
  }
  const streak = (prev?.streak ?? 0) + 1;
  if (streak >= SRS_MASTER_STREAK) {
    return { streak, dueAtPos: null, dueAt: null, mastered: true };
  }
  // tačan odgovor na karticu koja nikad nije pogrešena ne zakazuje ponavljanje
  if (!prev) return undefined;
  const days = SRS_DAYS[Math.min(streak - 1, SRS_DAYS.length - 1)];
  return { streak, dueAtPos: null, dueAt: now + days * DAY_MS, mastered: false };
}

export function isDue(e: SrsEntry, pos: number, now: number): boolean {
  if (e.mastered) return false;
  if (e.dueAtPos != null) return pos >= e.dueAtPos;
  if (e.dueAt != null) return now >= e.dueAt;
  return false;
}

export function masteredCount(p: Progress): number {
  return Object.values(p.srs).filter((e) => e.mastered).length;
}

/* ------------------------- raspodela ------------------------- */

/** Raspodeli `total` jedinica po imenima proporcionalno težinama (metoda najvećeg ostatka). */
export function distribute(total: number, weights: Record<string, number>): Record<string, number> {
  const names = Object.keys(weights);
  const out: Record<string, number> = {};
  if (!names.length || total <= 0) return out;
  const sum = names.reduce((s, n) => s + weights[n], 0) || 1;
  const parts = names.map((n) => {
    const exact = (weights[n] / sum) * total;
    return { n, floor: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = total - parts.reduce((s, p) => s + p.floor, 0);
  parts.sort((a, b) => b.rest - a.rest);
  for (const p of parts) {
    out[p.n] = p.floor + (left > 0 ? 1 : 0);
    if (left > 0) left--;
  }
  for (const n of names) if (!out[n]) delete out[n];
  return out;
}

/* ------------------------- izbor kartica ------------------------- */

export function tagsFor(mode: Mode): Tag[] {
  return mode === 'fokus' ? ['uci'] : mode === 'chill' ? ['chill'] : ['uci', 'chill'];
}

export function enabledTopicSet(state: AppState): Set<string> {
  return new Set(state.topics.filter((t) => t.enabled).map((t) => t.name));
}

export function isEligible(card: Card, state: AppState, topics: Set<string>): boolean {
  if (state.progress.skipped.includes(card.id)) return false;
  if (state.progress.srs[card.id]?.mastered) return false;
  if (card.tag === 'uci' && !topics.has(card.tema)) return false;
  return true;
}

export function unseenCount(state: AppState, mode: Mode): number {
  const topics = enabledTopicSet(state);
  const tags = tagsFor(mode);
  const skipped = new Set(state.progress.skipped);
  let n = 0;
  for (const c of state.cards) {
    if (!tags.includes(c.tag)) continue;
    if (state.progress.seen[c.id]) continue;
    if (skipped.has(c.id)) continue;
    if (c.tag === 'uci' && !topics.has(c.tema)) continue;
    n++;
  }
  return n;
}

export function weightedPick<T>(items: T[], weight: (t: T) => number, rng: () => number): T | null {
  if (!items.length) return null;
  const total = items.reduce((s, i) => s + Math.max(0.0001, weight(i)), 0);
  let r = rng() * total;
  for (const i of items) {
    r -= Math.max(0.0001, weight(i));
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

/**
 * Bira sledeću karticu.
 * 1) kartica za ponavljanje (spaced repetition) ima prednost,
 * 2) inače se bira tag po odnosu iz režima, pa ponderisano po težini teme, prvo među neviđenim.
 * `pos` je redni broj pozicije na kojoj će kartica biti prikazana.
 */
export function pickNext(
  state: AppState,
  mode: Mode,
  pos: number,
  recent: string[],
  rng: () => number = Math.random,
  now: number = Date.now(),
): Card | null {
  const topics = enabledTopicSet(state);
  const tags = tagsFor(mode);
  const recentSet = new Set(recent);
  const w = state.progress.weights;

  const eligible = state.cards.filter((c) => isEligible(c, state, topics));
  const byId = new Map(eligible.map((c) => [c.id, c]));

  // 1) ponavljanje
  const due: Array<{ card: Card; order: number }> = [];
  for (const [id, e] of Object.entries(state.progress.srs)) {
    const card = byId.get(id);
    if (!card || !tags.includes(card.tag) || recentSet.has(id)) continue;
    if (isDue(e, pos, now)) due.push({ card, order: e.dueAtPos ?? 0 });
  }
  if (due.length) {
    due.sort((a, b) => a.order - b.order);
    return due[0].card;
  }

  // 2) izbor taga
  let primary: Tag;
  if (mode === 'fokus') primary = 'uci';
  else if (mode === 'chill') primary = 'chill';
  else primary = rng() < state.settings.mixRatio ? 'uci' : 'chill';
  const other: Tag = primary === 'uci' ? 'chill' : 'uci';

  const fresh = (tag: Tag) =>
    eligible.filter((c) => c.tag === tag && !recentSet.has(c.id) && !state.progress.seen[c.id]);
  const tryOrder: Tag[] = tags.includes(other) ? [primary, other] : [primary];

  for (const tag of tryOrder) {
    const pool = fresh(tag);
    const pick = weightedPick(pool, (c) => weightOf(w, c.tema), rng);
    if (pick) return pick;
  }

  // 3) sve je viđeno: vrati one koje su najdavnije viđene
  for (const tag of tryOrder) {
    const pool = eligible
      .filter((c) => c.tag === tag && !recentSet.has(c.id))
      .sort((a, b) => (state.progress.seen[a.id] ?? 0) - (state.progress.seen[b.id] ?? 0));
    const older = pool.slice(0, Math.max(1, Math.ceil(pool.length / 2)));
    const pick = weightedPick(older, (c) => weightOf(w, c.tema), rng);
    if (pick) return pick;
  }
  return null;
}

/* ------------------------- pomoćno ------------------------- */

export function sampleText(text: string, max: number, rng: () => number = Math.random): string {
  if (text.length <= max) return text;
  const start = Math.floor(rng() * (text.length - max));
  let from = text.lastIndexOf('\n', start);
  if (from < 0 || start - from > 1500) from = start;
  return text.slice(from, from + max).trim();
}
