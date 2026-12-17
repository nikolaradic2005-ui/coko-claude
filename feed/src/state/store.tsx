import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState as RNAppState } from 'react-native';

import { AIError, generateCards, type GenOptions } from '@/lib/ai';
import {
  W_DWELL,
  W_LIKE,
  W_SAVE,
  W_SKIP,
  DWELL_SECONDS,
  bumpWeight,
  dayKey,
  unseenCount,
  updateSrs,
} from '@/lib/logic';
import {
  DEFAULT_SETTINGS,
  DEFAULT_TOPICS,
  type AppState,
  type Card,
  type Material,
  type Mode,
  type ModelId,
  type Progress,
  type Settings,
} from '@/lib/types';
import { SEED_CARDS } from '@/data/seed';

const KEYS = {
  cards: 'feed:cards:v1',
  progress: 'feed:progress:v1',
  topics: 'feed:topics:v1',
  materials: 'feed:materials:v1',
  settings: 'feed:settings:v1',
} as const;
const SECURE_KEY = 'anthropic_api_key';
const MAX_CARDS = 600;
const AUTO_GEN_THRESHOLD = 15;
const AUTO_GEN_COOLDOWN = 2 * 60 * 1000;

function emptyProgress(): Progress {
  return {
    seen: {},
    liked: [],
    saved: [],
    skipped: [],
    weights: {},
    watch: {},
    srs: {},
    served: 0,
    daily: {},
    quiz: {},
  };
}

function freshState(): AppState {
  return {
    cards: SEED_CARDS,
    progress: emptyProgress(),
    topics: DEFAULT_TOPICS.map((name) => ({ name, enabled: true })),
    materials: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

async function loadState(): Promise<AppState> {
  const base = freshState();
  try {
    const pairs = await AsyncStorage.multiGet(Object.values(KEYS));
    const m = Object.fromEntries(pairs) as Record<string, string | null>;
    const parse = <T,>(k: string, fallback: T): T => {
      try {
        return m[k] ? (JSON.parse(m[k] as string) as T) : fallback;
      } catch {
        return fallback;
      }
    };
    const cards = parse<Card[]>(KEYS.cards, base.cards);
    // seed uvek ostaje dostupan (ako ga je prethodna verzija imala manje)
    const have = new Set(cards.map((c) => c.id));
    const missingSeed = SEED_CARDS.filter((c) => !have.has(c.id) && !m[KEYS.cards]);
    return {
      cards: [...cards, ...missingSeed],
      progress: { ...emptyProgress(), ...parse<Partial<Progress>>(KEYS.progress, {}) },
      topics: parse(KEYS.topics, base.topics),
      materials: parse(KEYS.materials, base.materials),
      settings: { ...DEFAULT_SETTINGS, ...parse<Partial<Settings>>(KEYS.settings, {}) },
    };
  } catch {
    return base;
  }
}

function prune(cards: Card[], p: Progress): Card[] {
  if (cards.length <= MAX_CARDS) return cards;
  const keep = new Set([...p.saved, ...Object.keys(p.srs)]);
  let extra = cards.length - MAX_CARDS;
  const out: Card[] = [];
  for (const c of cards) {
    // brišemo najstarije AI kartice koje su već viđene i nisu sačuvane
    if (extra > 0 && c.izvor === 'ai' && p.seen[c.id] && !keep.has(c.id)) {
      extra--;
      continue;
    }
    out.push(c);
  }
  return out;
}

export interface GenStatus {
  running: boolean;
  error: string | null;
  lastAdded: number;
}

interface Api {
  ready: boolean;
  state: AppState;
  getState: () => AppState;
  mode: Mode;
  setMode: (m: Mode) => void;

  // feed događaji
  recordActivation: (id: string) => void;
  recordDwell: (id: string, seconds: number) => void;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  skip: (id: string) => void;
  answer: (id: string, correct: boolean) => void;

  // podešavanja
  setModel: (m: ModelId) => void;
  setDefaultMode: (m: Mode) => void;
  setMixRatio: (r: number) => void;
  addTopic: (name: string) => boolean;
  removeTopic: (name: string) => void;
  toggleTopic: (name: string) => void;

  // materijal
  addMaterial: (m: { naslov: string; tema: string; tekst: string }) => void;
  removeMaterial: (id: string) => void;

  // API ključ
  hasKey: boolean;
  keyHint: string;
  saveKey: (key: string) => Promise<void>;
  clearKey: () => Promise<void>;

  // generisanje
  gen: GenStatus;
  generate: (opts?: GenOptions) => Promise<number>;

  resetAll: () => Promise<void>;
}

const Ctx = createContext<Api | null>(null);

export function useApp(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp van AppProvider-a');
  return v;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(freshState);
  const [ready, setReady] = useState(false);
  const [mode, setModeState] = useState<Mode>('mix');
  const [hasKey, setHasKey] = useState(false);
  const [keyHint, setKeyHint] = useState('');
  const [gen, setGen] = useState<GenStatus>({ running: false, error: null, lastAdded: 0 });

  const ref = useRef<AppState>(state);
  const keyRef = useRef<string | null>(null);
  const genRunning = useRef(false);
  const lastFail = useRef(0);
  const lastAutoServed = useRef(-100);
  const saved = useRef<Partial<Record<keyof typeof KEYS, unknown>>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeRef = useRef<Mode>('mix');

  const update = useCallback((fn: (s: AppState) => AppState) => {
    const next = fn(ref.current);
    if (next === ref.current) return;
    ref.current = next;
    setState(next);
  }, []);

  /* ----- učitavanje ----- */
  useEffect(() => {
    let alive = true;
    (async () => {
      const s = await loadState();
      let key: string | null = null;
      try {
        key = await SecureStore.getItemAsync(SECURE_KEY);
      } catch {
        key = null;
      }
      if (!alive) return;
      ref.current = s;
      keyRef.current = key;
      saved.current = {
        cards: s.cards,
        progress: s.progress,
        topics: s.topics,
        materials: s.materials,
        settings: s.settings,
      };
      setState(s);
      setHasKey(!!key);
      setKeyHint(key ? `••••${key.slice(-4)}` : '');
      modeRef.current = s.settings.defaultMode;
      setModeState(s.settings.defaultMode);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ----- čuvanje (debounce) ----- */
  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const s = ref.current;
    const writes: Array<[string, string]> = [];
    (Object.keys(KEYS) as Array<keyof typeof KEYS>).forEach((k) => {
      if (saved.current[k] !== s[k]) {
        writes.push([KEYS[k], JSON.stringify(s[k])]);
        saved.current[k] = s[k];
      }
    });
    if (writes.length) {
      try {
        await AsyncStorage.multiSet(writes);
      } catch {
        // sledeći pokušaj će ponovo upisati
      }
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 400);
  }, [state, ready, flush]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st !== 'active') void flush();
    });
    return () => sub.remove();
  }, [flush]);

  /* ----- režim ----- */
  const setMode = useCallback((m: Mode) => {
    modeRef.current = m;
    setModeState(m);
  }, []);

  /* ----- feed događaji ----- */
  const recordActivation = useCallback(
    (id: string) =>
      update((s) => {
        const key = dayKey();
        const p = s.progress;
        return {
          ...s,
          progress: {
            ...p,
            seen: { ...p.seen, [id]: Date.now() },
            served: p.served + 1,
            daily: { ...p.daily, [key]: (p.daily[key] ?? 0) + 1 },
          },
        };
      }),
    [update],
  );

  const recordDwell = useCallback(
    (id: string, seconds: number) =>
      update((s) => {
        const card = s.cards.find((c) => c.id === id);
        if (!card || seconds < 0.5) return s;
        const p = s.progress;
        const secs = Math.min(seconds, 180);
        return {
          ...s,
          progress: {
            ...p,
            watch: { ...p.watch, [id]: (p.watch[id] ?? 0) + secs },
            weights: secs > DWELL_SECONDS ? bumpWeight(p.weights, card.tema, W_DWELL) : p.weights,
          },
        };
      }),
    [update],
  );

  const toggleLike = useCallback(
    (id: string) =>
      update((s) => {
        const card = s.cards.find((c) => c.id === id);
        if (!card) return s;
        const p = s.progress;
        const on = p.liked.includes(id);
        return {
          ...s,
          progress: {
            ...p,
            liked: on ? p.liked.filter((x) => x !== id) : [...p.liked, id],
            weights: bumpWeight(p.weights, card.tema, on ? -W_LIKE : W_LIKE),
          },
        };
      }),
    [update],
  );

  const toggleSave = useCallback(
    (id: string) =>
      update((s) => {
        const card = s.cards.find((c) => c.id === id);
        if (!card) return s;
        const p = s.progress;
        const on = p.saved.includes(id);
        return {
          ...s,
          progress: {
            ...p,
            saved: on ? p.saved.filter((x) => x !== id) : [...p.saved, id],
            weights: bumpWeight(p.weights, card.tema, on ? -W_SAVE : W_SAVE),
          },
        };
      }),
    [update],
  );

  const skip = useCallback(
    (id: string) =>
      update((s) => {
        const card = s.cards.find((c) => c.id === id);
        if (!card || s.progress.skipped.includes(id)) return s;
        const p = s.progress;
        return {
          ...s,
          progress: {
            ...p,
            skipped: [...p.skipped, id],
            weights: bumpWeight(p.weights, card.tema, W_SKIP),
          },
        };
      }),
    [update],
  );

  const answer = useCallback(
    (id: string, correct: boolean) =>
      update((s) => {
        const card = s.cards.find((c) => c.id === id);
        if (!card) return s;
        const p = s.progress;
        const quiz = { ...p.quiz };
        if (card.tip === 'kviz') {
          const q = quiz[card.tema] ?? { ok: 0, total: 0 };
          quiz[card.tema] = { ok: q.ok + (correct ? 1 : 0), total: q.total + 1 };
        }
        const srs = { ...p.srs };
        const entry = updateSrs(p.srs[id], correct, p.served, Date.now());
        if (entry) srs[id] = entry;
        return { ...s, progress: { ...p, quiz, srs } };
      }),
    [update],
  );

  /* ----- podešavanja ----- */
  const setModel = useCallback(
    (model: ModelId) => update((s) => ({ ...s, settings: { ...s.settings, model } })),
    [update],
  );
  const setDefaultMode = useCallback(
    (defaultMode: Mode) => update((s) => ({ ...s, settings: { ...s.settings, defaultMode } })),
    [update],
  );
  const setMixRatio = useCallback(
    (r: number) =>
      update((s) => ({
        ...s,
        settings: { ...s.settings, mixRatio: Math.min(0.9, Math.max(0.1, Math.round(r * 10) / 10)) },
      })),
    [update],
  );

  const addTopic = useCallback(
    (raw: string) => {
      const name = raw.trim();
      if (!name) return false;
      if (ref.current.topics.some((t) => t.name.toLowerCase() === name.toLowerCase())) return false;
      update((s) => ({ ...s, topics: [...s.topics, { name, enabled: true }] }));
      return true;
    },
    [update],
  );
  const removeTopic = useCallback(
    (name: string) => update((s) => ({ ...s, topics: s.topics.filter((t) => t.name !== name) })),
    [update],
  );
  const toggleTopic = useCallback(
    (name: string) =>
      update((s) => ({
        ...s,
        topics: s.topics.map((t) => (t.name === name ? { ...t, enabled: !t.enabled } : t)),
      })),
    [update],
  );

  /* ----- materijal ----- */
  const addMaterial = useCallback(
    (m: { naslov: string; tema: string; tekst: string }) =>
      update((s) => ({
        ...s,
        materials: [
          ...s.materials,
          {
            id: `mat_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
            naslov: m.naslov.trim() || 'Bez naslova',
            tema: m.tema,
            tekst: m.tekst.trim(),
            createdAt: Date.now(),
          } satisfies Material,
        ],
      })),
    [update],
  );
  const removeMaterial = useCallback(
    (id: string) => update((s) => ({ ...s, materials: s.materials.filter((m) => m.id !== id) })),
    [update],
  );

  /* ----- API ključ ----- */
  const saveKey = useCallback(async (key: string) => {
    const k = key.trim();
    if (!k) return;
    await SecureStore.setItemAsync(SECURE_KEY, k);
    keyRef.current = k;
    lastFail.current = 0;
    setHasKey(true);
    setKeyHint(`••••${k.slice(-4)}`);
    setGen((g) => ({ ...g, error: null }));
  }, []);

  const clearKey = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync(SECURE_KEY);
    } catch {
      // nema ključa
    }
    keyRef.current = null;
    setHasKey(false);
    setKeyHint('');
  }, []);

  /* ----- generisanje ----- */
  const generate = useCallback(
    async (opts?: GenOptions): Promise<number> => {
      if (genRunning.current) return 0;
      genRunning.current = true;
      setGen((g) => ({ ...g, running: true, error: null }));
      try {
        const s = ref.current;
        const cards = await generateCards({
          apiKey: keyRef.current,
          model: s.settings.model,
          state: s,
          mode: modeRef.current,
          options: opts,
        });
        update((cur) => ({ ...cur, cards: prune([...cur.cards, ...cards], cur.progress) }));
        setGen({ running: false, error: null, lastAdded: cards.length });
        return cards.length;
      } catch (e) {
        lastFail.current = Date.now();
        const msg =
          e instanceof AIError ? e.message : 'Nešto je pošlo naopako pri generisanju. Pokušaj ponovo.';
        setGen({ running: false, error: msg, lastAdded: 0 });
        return 0;
      } finally {
        genRunning.current = false;
      }
    },
    [update],
  );

  /* ----- automatsko generisanje u pozadini ----- */
  useEffect(() => {
    if (!ready || !hasKey || genRunning.current) return;
    if (Date.now() - lastFail.current < AUTO_GEN_COOLDOWN) return;
    // ne generiši ponovo dok nije prikazano bar 5 novih kartica (zaštita od petlje i troška)
    if (state.progress.served - lastAutoServed.current < 5) return;
    if (unseenCount(state, mode) < AUTO_GEN_THRESHOLD) {
      lastAutoServed.current = state.progress.served;
      void generate();
    }
  }, [ready, hasKey, state, mode, generate]);

  /* ----- brisanje svega ----- */
  const resetAll = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove(Object.values(KEYS));
    } catch {
      // ignoriši
    }
    await clearKey();
    const s = freshState();
    ref.current = s;
    saved.current = {
      cards: s.cards,
      progress: s.progress,
      topics: s.topics,
      materials: s.materials,
      settings: s.settings,
    };
    setState(s);
    setGen({ running: false, error: null, lastAdded: 0 });
    modeRef.current = s.settings.defaultMode;
    setModeState(s.settings.defaultMode);
  }, [clearKey]);

  const api = useMemo<Api>(
    () => ({
      ready,
      state,
      getState: () => ref.current,
      mode,
      setMode,
      recordActivation,
      recordDwell,
      toggleLike,
      toggleSave,
      skip,
      answer,
      setModel,
      setDefaultMode,
      setMixRatio,
      addTopic,
      removeTopic,
      toggleTopic,
      addMaterial,
      removeMaterial,
      hasKey,
      keyHint,
      saveKey,
      clearKey,
      gen,
      generate,
      resetAll,
    }),
    [
      ready, state, mode, setMode, recordActivation, recordDwell, toggleLike, toggleSave, skip, answer,
      setModel, setDefaultMode, setMixRatio, addTopic, removeTopic, toggleTopic, addMaterial,
      removeMaterial, hasKey, keyHint, saveKey, clearKey, gen, generate, resetAll,
    ],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
