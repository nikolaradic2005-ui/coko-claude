export type CardType =
  | 'lekcija'
  | 'kviz'
  | 'flash'
  | 'pojam_dana'
  | 'fitnes'
  | 'stil'
  | 'zanimljivost';

export type Tag = 'uci' | 'chill';
export type Mode = 'fokus' | 'mix' | 'chill';
export type ModelId = 'claude-haiku-5-5' | 'claude-sonnet-5-5';

export interface Card {
  id: string;
  tip: CardType;
  tag: Tag;
  tema: string;
  naslov: string;
  tekst: string;
  primer?: string;
  pitanje?: string;
  odgovori?: string[];
  tacan?: number;
  objasnjenje?: string;
  prednja?: string;
  zadnja?: string;
  proveri?: boolean;
  /** id materijala iz kog je kartica napravljena */
  materijal?: string;
  izvor?: 'seed' | 'ai';
}

export interface Topic {
  name: string;
  enabled: boolean;
}

export interface Material {
  id: string;
  naslov: string;
  tema: string;
  tekst: string;
  createdAt: number;
}

export interface SrsEntry {
  /** koliko puta zaredom pogođeno */
  streak: number;
  /** vraća se kad redni broj prikazane kartice dostigne ovu vrednost */
  dueAtPos: number | null;
  /** vraća se kad vreme dostigne ovu vrednost (ms) */
  dueAt: number | null;
  mastered: boolean;
}

export interface QuizStat {
  ok: number;
  total: number;
}

export interface Progress {
  /** id kartice -> poslednji put viđena (ms) */
  seen: Record<string, number>;
  liked: string[];
  saved: string[];
  skipped: string[];
  /** tema -> težina */
  weights: Record<string, number>;
  /** id kartice -> ukupno sekundi gledanja */
  watch: Record<string, number>;
  srs: Record<string, SrsEntry>;
  /** koliko je kartica ukupno prikazano (za SRS "posle 10 kartica") */
  served: number;
  /** YYYY-MM-DD -> broj kartica taj dan */
  daily: Record<string, number>;
  /** tema -> rezultati kvizova */
  quiz: Record<string, QuizStat>;
}

export interface Settings {
  model: ModelId;
  defaultMode: Mode;
  /** udeo učenja u Mix režimu, 0..1 */
  mixRatio: number;
}

export interface AppState {
  cards: Card[];
  progress: Progress;
  topics: Topic[];
  materials: Material[];
  settings: Settings;
}

export const LEARN_TYPES: CardType[] = ['lekcija', 'kviz', 'flash', 'pojam_dana'];
export const CHILL_TYPES: CardType[] = ['fitnes', 'stil', 'zanimljivost'];

export const TYPE_LABEL: Record<CardType, string> = {
  lekcija: 'Lekcija',
  kviz: 'Kviz',
  flash: 'Flash kartica',
  pojam_dana: 'Pojam dana',
  fitnes: 'Fitnes',
  stil: 'Stil',
  zanimljivost: 'Zanimljivost',
};

export const MODE_LABEL: Record<Mode, string> = {
  fokus: 'Fokus',
  mix: 'Mix',
  chill: 'Chill',
};

/** Fiksne chill teme i tip kartice koji im pripada. */
export const CHILL_THEMES: Record<string, CardType> = {
  Fitnes: 'fitnes',
  Ishrana: 'fitnes',
  'Muški stil': 'stil',
  Grooming: 'stil',
  Mirisi: 'stil',
  Psihologija: 'zanimljivost',
  Novac: 'zanimljivost',
  Istorija: 'zanimljivost',
  Putovanja: 'zanimljivost',
};

export const DEFAULT_TOPICS: string[] = [
  'Oštećenje sluha i razvoj govora i jezika',
  'Vizuelna podrška u razvoju govora kod dece oštećenog sluha',
  'Audiologija (osnove)',
  'Kohlearni implant i slušni aparati',
  'Razvoj govora i jezika kod dece',
  'Poremećaji artikulacije',
  'Mucanje',
  'Specifični jezički poremećaj',
  'Disleksija i disgrafija',
  'Afazija',
  'AAC (augmentativna i alternativna komunikacija)',
  'Logopedska procena i dijagnostika',
];

export const DEFAULT_SETTINGS: Settings = {
  model: 'claude-haiku-5-5',
  defaultMode: 'mix',
  mixRatio: 0.6,
};
