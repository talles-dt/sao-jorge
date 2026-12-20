export type OctoechosLevel = 'reader' | 'cantor_functional' | 'cantor_autonomous';
export type Genus = 'diatonic' | 'soft_chromatic' | 'hard_chromatic' | 'enharmonic';
export type NoteName = 'Ni' | 'Pa' | 'Vou' | 'Ga' | 'Di' | 'Ke' | 'Zo' | "Ni'";
export type SrsQueue = 'neume' | 'ear_tone' | 'cadence';
export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface ToneDefinition {
  id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  short: string;
  name: string;
  genus: Genus;
  genusLabel: string;
  baseIdx: number;
  baseName: NoteName;
  apichima: string;
  maqam: string;
  description: string;
  apichimaSeq: readonly number[];
}

export interface SrsCardState {
  cardKey: string;
  queue: SrsQueue;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt?: string | null;
}

export const NOTE_NAMES: readonly NoteName[] = ['Ni', 'Pa', 'Vou', 'Ga', 'Di', 'Ke', 'Zo', "Ni'"];

// Accumulated moria from Ni (0..72) per 1881 Patriarchal Commission
export const GENUS_MORIA: Record<Genus, readonly number[]> = {
  diatonic: [0, 12, 22, 30, 42, 54, 64, 72],
  soft_chromatic: [0, 8, 22, 30, 42, 50, 64, 72],
  hard_chromatic: [0, 6, 26, 30, 42, 48, 68, 72],
  enharmonic: [0, 12, 24, 30, 42, 54, 60, 72],
} as const;

export const TET_MORIA: readonly number[] = [0, 12, 24, 30, 42, 54, 66, 72] as const;

export const OCTOECHOS_TONES: readonly ToneDefinition[] = [
  {
    id: 1, short: '1º Tom', name: '1º Tom (Autêntico)', genus: 'diatonic', genusLabel: 'Diatônico',
    baseIdx: 1, baseName: 'Pa', apichima: 'Ananes', maqam: 'Bayātī',
    description: 'Base em Pa na escala diatônica natural. Cadências principais em Pa, Di e Ke, com atração de Zo bemol ao descer.',
    apichimaSeq: [1, 2, 3, 4, 3, 2, 1],
  },
  {
    id: 2, short: '2º Tom', name: '2º Tom (Autêntico)', genus: 'soft_chromatic', genusLabel: 'Cromático Brando',
    baseIdx: 4, baseName: 'Di', apichima: 'Neanes', maqam: 'Huzām / Sīkāh',
    description: 'Escala cromática branda (8-14-8) centrada em Di ou Vou.',
    apichimaSeq: [4, 5, 4, 3, 2, 3, 4],
  },
  {
    id: 3, short: '3º Tom', name: '3º Tom (Autêntico)', genus: 'enharmonic', genusLabel: 'Enarmônico',
    baseIdx: 3, baseName: 'Ga', apichima: 'Nana', maqam: 'Ajam',
    description: 'Base em Ga com Zo bemol fixo.',
    apichimaSeq: [3, 4, 5, 4, 3],
  },
  {
    id: 4, short: '4º Tom', name: '4º Tom (Autêntico)', genus: 'diatonic', genusLabel: 'Diatônico',
    baseIdx: 2, baseName: 'Vou', apichima: 'Legetos / Agia', maqam: 'Sīkāh / Rast',
    description: 'Base em Vou (Legetos, irmológico) e Di ou Pa (Agia, estiquirárico e papádico).',
    apichimaSeq: [2, 3, 4, 3, 2],
  },
  {
    id: 5, short: '1º Plagal', name: '1º Tom Plagal (Tom 5)', genus: 'diatonic', genusLabel: 'Diatônico',
    baseIdx: 1, baseName: 'Pa', apichima: 'Aneanes', maqam: 'Bayātī / Ḥusaynī',
    description: 'Base em Pa (irmológico/estiquirárico) ou Ke (papádico).',
    apichimaSeq: [1, 2, 3, 4, 5, 4, 3, 2, 1],
  },
  {
    id: 6, short: '2º Plagal', name: '2º Tom Plagal (Tom 6)', genus: 'hard_chromatic', genusLabel: 'Cromático Duro',
    baseIdx: 1, baseName: 'Pa', apichima: 'Necheanes', maqam: 'Ḥijāz',
    description: 'Escala cromática dura (6-20-4) com dois tetracordes de segunda aumentada.',
    apichimaSeq: [1, 2, 3, 4, 3, 2, 1],
  },
  {
    id: 7, short: 'Grave (Varis)', name: 'Tom Grave / Varis (Tom 7)', genus: 'enharmonic', genusLabel: 'Enarmônico / Diatônico',
    baseIdx: 3, baseName: 'Ga', apichima: 'Aanes', maqam: 'Ajam / Irāq',
    description: 'Enarmônico em Ga nos gêneros irmológico e estiquirárico; diatônico em Zo grave no papádico.',
    apichimaSeq: [3, 2, 1, 0, 1, 2, 3],
  },
  {
    id: 8, short: '4º Plagal', name: '4º Tom Plagal (Tom 8)', genus: 'diatonic', genusLabel: 'Diatônico',
    baseIdx: 0, baseName: 'Ni', apichima: 'Neagie', maqam: 'Rast',
    description: 'Base em Ni (e variante em Ga). Porta de entrada da escala diatônica bizantina.',
    apichimaSeq: [0, 1, 2, 3, 4, 3, 2, 1, 0],
  },
] as const;

export function moriaToFrequency(baseNiHz: number, moria: number): number {
  return baseNiHz * Math.pow(2, moria / 72);
}

export function frequencyToMoriaOffset(freqHz: number, targetHz: number): number {
  return 72 * Math.log2(freqHz / targetHz);
}

// SM-2 spaced repetition update (shared between client optimistic UI and Cloudflare Worker)
export function applySrsReview(card: SrsCardState, rating: SrsRating, now = new Date()): SrsCardState {
  const qualityMap: Record<SrsRating, number> = { again: 1, hard: 3, good: 4, easy: 5 };
  const q = qualityMap[rating];

  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const due = new Date(now.getTime() + intervalDays * 86_400_000);

  return {
    ...card,
    easeFactor: Number(easeFactor.toFixed(2)),
    intervalDays,
    repetitions,
    lastReviewedAt: now.toISOString(),
    dueAt: due.toISOString(),
  };
}
