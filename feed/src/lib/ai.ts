import { distribute, sampleText, weightOf } from './logic';
import {
  CHILL_THEMES,
  CHILL_TYPES,
  LEARN_TYPES,
  type AppState,
  type Card,
  type CardType,
  type Material,
  type Mode,
  type ModelId,
} from './types';

export const API_URL = 'https://api.anthropic.com/v1/messages';
export const BATCH_SIZE = 20;
const MATERIAL_CHARS = 6000;

export type AIErrorKind = 'no_key' | 'auth' | 'network' | 'rate' | 'server' | 'parse' | 'other';

export class AIError extends Error {
  kind: AIErrorKind;
  constructor(kind: AIErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

/* ------------------------- plan generisanja ------------------------- */

export interface GenOptions {
  /** koliko kartica tražiti */
  count?: number;
  /** ako je zadato: samo kartice učenja iz ovog materijala */
  materialId?: string;
}

export interface GenPlan {
  learn: Record<string, number>; // tema -> broj
  chill: Record<string, number>; // chill tema -> broj
  materials: Material[]; // materijali koji se šalju modelu
}

export function buildPlan(
  state: AppState,
  mode: Mode,
  opts: GenOptions = {},
  rng: () => number = Math.random,
): GenPlan {
  const count = opts.count ?? BATCH_SIZE;
  const w = state.progress.weights;
  const enabled = state.topics.filter((t) => t.enabled).map((t) => t.name);

  let learnShare = mode === 'fokus' ? 1 : mode === 'chill' ? 0 : state.settings.mixRatio;
  let topicNames = enabled;

  if (opts.materialId) {
    const m = state.materials.find((x) => x.id === opts.materialId);
    if (!m) throw new AIError('other', 'Materijal nije pronađen.');
    topicNames = [m.tema];
    learnShare = 1;
  }

  // ako nema aktivnih tema učenja, sve ide u chill
  if (!topicNames.length) learnShare = 0;

  const learnCount = Math.round(count * learnShare);
  const chillCount = count - learnCount;

  const learnW: Record<string, number> = {};
  for (const t of topicNames) learnW[t] = weightOf(w, t);
  const chillW: Record<string, number> = {};
  for (const t of Object.keys(CHILL_THEMES)) chillW[t] = weightOf(w, t);

  const learn = distribute(learnCount, learnW);
  const chill = distribute(chillCount, chillW);

  const used = new Set(Object.keys(learn));
  let materials = state.materials.filter((m) => used.has(m.tema));
  if (opts.materialId) materials = materials.filter((m) => m.id === opts.materialId);
  // da prompt ne naraste: najviše 3 materijala, nasumično
  if (materials.length > 3) {
    materials = [...materials].sort(() => rng() - 0.5).slice(0, 3);
  }
  return { learn, chill, materials };
}

export function buildPrompt(
  state: AppState,
  mode: Mode,
  opts: GenOptions = {},
  rng: () => number = Math.random,
): { system: string; user: string; plan: GenPlan } {
  const plan = buildPlan(state, mode, opts, rng);
  const count = opts.count ?? BATCH_SIZE;

  const system =
    'Ti praviš kartice za ličnu mobilnu aplikaciju studenta logopedije: kartice za učenje i kartice za opuštanje. ' +
    'Odgovaraš ISKLJUČIVO validnim JSON nizom kartica. Bez uvoda, bez objašnjenja, bez markdown ograda. ' +
    'Jezik je srpski, latinica (ekavica). Ne koristi emoji. Ne izmišljaj činjenice; kada nisi siguran, napiši oprezniju tvrdnju.';

  const lines: string[] = [];
  lines.push(`Napravi tačno ${count} kartica. Raspodela po temama (veći broj znači da mi je tema važnija):`);

  const learnEntries = Object.entries(plan.learn);
  if (learnEntries.length) {
    lines.push('', 'KARTICE UČENJA (tag "uci"):');
    for (const [tema, n] of learnEntries) {
      const mats = plan.materials.filter((m) => m.tema === tema);
      lines.push(
        `- tema "${tema}": ${n} kartica` + (mats.length ? ` (IMA MATERIJAL: ${mats.map((m) => m.id).join(', ')})` : ' (nema materijala)'),
      );
    }
    lines.push(
      'Tipove kartica učenja izmešaj otprilike ovako: lekcija 25%, kviz 35%, flash 25%, pojam_dana 15%.',
    );
  }

  const chillEntries = Object.entries(plan.chill);
  if (chillEntries.length) {
    lines.push('', 'KARTICE ZA OPUŠTANJE (tag "chill"):');
    for (const [tema, n] of chillEntries) {
      lines.push(`- tema "${tema}": ${n} kartica, tip "${CHILL_THEMES[tema]}"`);
    }
  }

  lines.push(
    '',
    'PRAVILA PO TIPU:',
    '- lekcija: "naslov", "tekst" (60-90 reči, jasno objašnjenje), "primer" (jedan konkretan primer iz prakse).',
    '- kviz: "pitanje", "odgovori" (tačno 4 stringa), "tacan" (indeks 0-3; menjaj mesto tačnog odgovora), "objasnjenje" (1-2 rečenice). "tekst" neka bude prazan string.',
    '- flash: "prednja" (kratak pojam), "zadnja" (definicija u 1-2 rečenice). "tekst" neka bude prazan string.',
    '- pojam_dana: "naslov" (stručni termin), "tekst" (definicija), "primer" (u kom kontekstu se koristi).',
    '- fitnes: "naslov", "tekst" (30-60 reči): kratka vežba ili izazov koji može odmah da se uradi, ili savet o ishrani.',
    '- stil: "naslov", "tekst" (30-60 reči): konkretan savet o muškom stilu, groomingu ili mirisima.',
    '- zanimljivost: "naslov", "tekst" (40-80 reči): kratka zanimljiva priča ili činjenica.',
    '',
    'Svaka kartica ima polja: "id", "tip", "tag", "tema", "naslov", "tekst", a po potrebi "primer", "pitanje", "odgovori", "tacan", "objasnjenje", "prednja", "zadnja", "proveri".',
    'Polje "tema" mora biti tačno jedna od tema iz liste gore (isti tekst).',
  );

  if (plan.materials.length) {
    lines.push(
      '',
      'MATERIJAL: za teme koje IMAJU MATERIJAL pravi kartice ISKLJUČIVO iz tog teksta. Ne dodaj informacije koje nisu u njemu. ' +
        'Takvim karticama dodaj polje "materijal" sa id-jem materijala i "proveri": false. ' +
        'Za teme bez materijala koristi opšte znanje i stavi "proveri": true. Kartice za opuštanje imaju "proveri": false.',
    );
    for (const m of plan.materials) {
      lines.push('', `=== MATERIJAL id=${m.id} tema="${m.tema}" naslov="${m.naslov}" ===`, sampleText(m.tekst, MATERIAL_CHARS, rng), `=== KRAJ MATERIJALA ${m.id} ===`);
    }
  } else if (learnEntries.length) {
    lines.push('', 'Nema materijala: sve kartice učenja prave se iz opšteg znanja i imaju "proveri": true.');
  }

  const recent = state.cards
    .filter((c) => c.izvor === 'ai')
    .slice(-40)
    .map((c) => c.naslov)
    .filter(Boolean);
  const seedTitles = state.cards.filter((c) => c.izvor === 'seed').map((c) => c.naslov);
  const avoid = [...seedTitles, ...recent].slice(-60);
  if (avoid.length) {
    lines.push('', `Ne ponavljaj ove naslove, već nađi nove uglove: ${avoid.join(' | ')}`);
  }

  lines.push('', 'Vrati samo JSON niz, počinje sa [ i završava se sa ].');
  return { system, user: lines.join('\n'), plan };
}

/* ------------------------- parsing ------------------------- */

/**
 * Izvlači JSON niz iz teksta koji može imati višak (ograde, uvod, prekinut niz).
 * 1) pokuša ceo niz od prvog [ do poslednjeg ],
 * 2) ako ne uspe, skenira pojedinačne objekte { ... } i uzima one koji se parsiraju.
 */
export function extractJsonArray(text: string): unknown[] {
  const cleaned = text.replace(/```(?:json)?/gi, '');
  const first = cleaned.indexOf('[');
  const last = cleaned.lastIndexOf(']');
  if (first >= 0 && last > first) {
    try {
      const parsed = JSON.parse(cleaned.slice(first, last + 1));
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // padamo na skeniranje objekata
    }
  }
  const out: unknown[] = [];
  const src = first >= 0 ? cleaned.slice(first + 1) : cleaned;
  let depth = 0;
  let start = -1;
  let inStr = false;
  let esc = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start >= 0) {
        try {
          out.push(JSON.parse(src.slice(start, i + 1)));
        } catch {
          // preskoči lošu karticu
        }
        start = -1;
      }
      if (depth < 0) depth = 0;
    }
  }
  return out;
}

const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;

function str(v: unknown, max = 1500): string {
  if (typeof v !== 'string') return '';
  return v.replace(EMOJI, '').replace(/\s+\n/g, '\n').trim().slice(0, max);
}

function normalizeTema(raw: string, candidates: string[]): string | null {
  const lc = raw.trim().toLowerCase();
  if (!lc) return null;
  const exact = candidates.find((c) => c.toLowerCase() === lc);
  if (exact) return exact;
  const part = candidates.find((c) => c.toLowerCase().includes(lc) || lc.includes(c.toLowerCase()));
  return part ?? null;
}

function parseAnswerIndex(v: unknown): number | null {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3) return v;
  if (typeof v === 'string') {
    const t = v.trim().toLowerCase();
    if (/^[0-3]$/.test(t)) return Number(t);
    if (/^[a-d]$/.test(t)) return t.charCodeAt(0) - 97;
  }
  return null;
}

export interface ValidateCtx {
  /** dozvoljene teme učenja */
  learnTopics: string[];
  materials: Material[];
}

/** Proverava jednu karticu iz odgovora modela. Vraća null ako je loša. */
export function validateCard(raw: unknown, ctx: ValidateCtx): Omit<Card, 'id'> | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const tip = str(r.tip, 30).toLowerCase() as CardType;
  const isLearn = LEARN_TYPES.includes(tip);
  const isChill = CHILL_TYPES.includes(tip);
  if (!isLearn && !isChill) return null;

  const naslov = str(r.naslov, 140);
  const tekst = str(r.tekst, 1500);
  const rawTema = str(r.tema, 160);

  let tema: string | null;
  if (isLearn) {
    tema = normalizeTema(rawTema, ctx.learnTopics);
  } else {
    tema = normalizeTema(rawTema, Object.keys(CHILL_THEMES));
    if (!tema) tema = Object.keys(CHILL_THEMES).find((t) => CHILL_THEMES[t] === tip) ?? null;
  }
  if (!tema) return null;

  const base: Omit<Card, 'id'> = {
    tip,
    tag: isLearn ? 'uci' : 'chill',
    tema,
    naslov,
    tekst,
    izvor: 'ai',
  };

  switch (tip) {
    case 'lekcija': {
      const primer = str(r.primer, 800);
      if (!naslov || tekst.length < 120) return null;
      base.primer = primer || undefined;
      break;
    }
    case 'pojam_dana': {
      if (!naslov || tekst.length < 15) return null;
      base.primer = str(r.primer, 800) || undefined;
      break;
    }
    case 'kviz': {
      const pitanje = str(r.pitanje, 400);
      const odg = Array.isArray(r.odgovori) ? r.odgovori.map((o) => str(o, 300)) : [];
      const tacan = parseAnswerIndex(r.tacan);
      if (!pitanje || odg.length !== 4 || odg.some((o) => !o) || tacan === null) return null;
      if (new Set(odg.map((o) => o.toLowerCase())).size !== 4) return null;
      base.pitanje = pitanje;
      base.odgovori = odg;
      base.tacan = tacan;
      base.objasnjenje = str(r.objasnjenje, 600);
      base.naslov = naslov || 'Kviz';
      break;
    }
    case 'flash': {
      const prednja = str(r.prednja, 200);
      const zadnja = str(r.zadnja, 600);
      if (!prednja || !zadnja) return null;
      base.prednja = prednja;
      base.zadnja = zadnja;
      base.naslov = naslov || prednja;
      break;
    }
    default: {
      // fitnes, stil, zanimljivost
      if (!naslov || tekst.length < 30) return null;
    }
  }

  if (isLearn) {
    const matId = str(r.materijal, 80);
    let mat = ctx.materials.find((m) => m.id === matId);
    if (!mat) {
      // model je propustio id: ako tema ima tačno jedan materijal, pripiši mu karticu
      const forTema = ctx.materials.filter((m) => m.tema === tema);
      if (forTema.length === 1 && r.proveri === false) mat = forTema[0];
    }
    if (mat && mat.tema === tema) {
      base.materijal = mat.id;
      base.proveri = false;
    } else {
      base.proveri = true; // iz opšteg znanja, uvek označi
    }
  }
  return base;
}

export function parseCards(text: string, ctx: ValidateCtx, now: number = Date.now()): Card[] {
  const raw = extractJsonArray(text);
  const out: Card[] = [];
  const titles = new Set<string>();
  raw.forEach((item, i) => {
    const v = validateCard(item, ctx);
    if (!v) return;
    const key = `${v.tip}|${(v.naslov || v.pitanje || v.prednja || '').toLowerCase()}`;
    if (titles.has(key)) return;
    titles.add(key);
    out.push({ ...v, id: `ai_${now.toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}` });
  });
  return out;
}

/* ------------------------- poziv API-ja ------------------------- */

interface ApiResponse {
  content?: Array<{ type: string; text?: string }>;
  stop_reason?: string;
  error?: { type?: string; message?: string };
}

export async function generateCards(args: {
  apiKey: string | null;
  model: ModelId;
  state: AppState;
  mode: Mode;
  options?: GenOptions;
  signal?: AbortSignal;
}): Promise<Card[]> {
  const { apiKey, model, state, mode, options } = args;
  if (!apiKey) {
    throw new AIError('no_key', 'Nema API ključa. Unesi ga u Podešavanjima.');
  }
  const { system, user, plan } = buildPrompt(state, mode, options);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  args.signal?.addEventListener('abort', () => controller.abort());

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 12000,
        system,
        messages: [{ role: 'user', content: user }],
      }),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timer);
    if ((e as { name?: string })?.name === 'AbortError') {
      throw new AIError('network', 'Zahtev je istekao. Proveri internet i pokušaj ponovo.');
    }
    throw new AIError('network', 'Nema interneta ili Anthropic nije dostupan. Proveri vezu i pokušaj ponovo.');
  }
  clearTimeout(timer);

  let body: ApiResponse | null = null;
  try {
    body = (await res.json()) as ApiResponse;
  } catch {
    body = null;
  }

  if (!res.ok) {
    const apiMsg = body?.error?.message ? ` (${body.error.message})` : '';
    if (res.status === 401 || res.status === 403) {
      throw new AIError('auth', 'API ključ nije validan ili nema dozvolu. Proveri ključ u Podešavanjima.');
    }
    if (res.status === 429) {
      throw new AIError('rate', 'Previše zahteva ili je potrošen limit. Pokušaj ponovo malo kasnije.');
    }
    if (res.status === 404) {
      throw new AIError('other', `Model "${model}" nije pronađen za ovaj ključ.${apiMsg}`);
    }
    if (res.status >= 500) {
      throw new AIError('server', 'Anthropic servis je trenutno preopterećen. Pokušaj ponovo za koji minut.');
    }
    throw new AIError('other', `Greška API-ja (${res.status}).${apiMsg}`);
  }

  const text = (body?.content ?? [])
    .filter((b) => b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
  if (!text.trim()) throw new AIError('parse', 'Model nije vratio nikakav tekst.');

  const cards = parseCards(text, {
    learnTopics: Object.keys(plan.learn),
    materials: plan.materials,
  });
  if (!cards.length) {
    throw new AIError('parse', 'Odgovor modela nije sadržao nijednu ispravnu karticu. Pokušaj ponovo.');
  }
  return cards;
}
