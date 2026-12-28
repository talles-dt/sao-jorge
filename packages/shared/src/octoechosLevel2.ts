import type { Genus, NoteName } from './octoechos';

export type CadenceKind = 'imperfect' | 'perfect' | 'final';
export type ExpandedSignCategory = 'compound' | 'temporal' | 'aphona' | 'fthora';
export type ChantStyle = 'heirmologic' | 'sticheraric' | 'recitative_modal';
export type AnchorPieceSlug = 'apolytikion' | 'kekragarion' | 'sticheron' | 'prokeimenon';

export interface CadenceDefinition {
  srsKey: string;
  toneId: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  kind: CadenceKind;
  label: string;
  isonIdx: number;
  notes: readonly number[];
}

export interface ExpandedSignDefinition {
  id: string;
  category: ExpandedSignCategory;
  name: string;
  description: string;
  demoSeq: readonly number[];
  demoGenus: Genus;
  fast?: boolean;
}

export interface IsokratimaStep {
  noteIdx: number;
  syllable: string;
  targetIson: number;
}

export interface IsokratimaDrillDefinition {
  toneId: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  fthoraLabel: string;
  isonChoices: readonly number[];
  steps: readonly IsokratimaStep[];
}

export interface AnchorPieceMetadata {
  id: string;
  toneId: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  slug: AnchorPieceSlug;
  title: string;
  style: ChantStyle;
  r2AudioKey: string;
  byzHtmlPath: string;
}

export const OCTOECHOS_CADENCES: readonly CadenceDefinition[] = [
  // Tone 1
  { srsKey: 't1-imp', toneId: 1, kind: 'imperfect', label: 'Cadência Imperfeita (em Di)', isonIdx: 4, notes: [1, 2, 3, 4, 5, 4] },
  { srsKey: 't1-perf', toneId: 1, kind: 'perfect', label: 'Cadência Perfeita (em Pa)', isonIdx: 1, notes: [4, 3, 2, 3, 2, 1] },
  { srsKey: 't1-fin', toneId: 1, kind: 'final', label: 'Cadência Final (em Pa)', isonIdx: 1, notes: [3, 2, 1, 0, 1, 1] },
  // Tone 2
  { srsKey: 't2-imp', toneId: 2, kind: 'imperfect', label: 'Cadência Imperfeita (em Di)', isonIdx: 4, notes: [2, 3, 4, 5, 4] },
  { srsKey: 't2-perf', toneId: 2, kind: 'perfect', label: 'Cadência Perfeita (em Vou)', isonIdx: 2, notes: [4, 3, 2, 3, 2] },
  { srsKey: 't2-fin', toneId: 2, kind: 'final', label: 'Cadência Final (em Di)', isonIdx: 4, notes: [5, 4, 3, 4, 4] },
  // Tone 3
  { srsKey: 't3-imp', toneId: 3, kind: 'imperfect', label: 'Cadência Imperfeita (em Ke)', isonIdx: 5, notes: [3, 4, 5, 6, 5] },
  { srsKey: 't3-perf', toneId: 3, kind: 'perfect', label: 'Cadência Perfeita (em Pa)', isonIdx: 1, notes: [4, 3, 2, 1, 1] },
  { srsKey: 't3-fin', toneId: 3, kind: 'final', label: 'Cadência Final (em Ga)', isonIdx: 3, notes: [5, 4, 3, 2, 3] },
  // Tone 4
  { srsKey: 't4-imp', toneId: 4, kind: 'imperfect', label: 'Cadência Imperfeita (em Di)', isonIdx: 4, notes: [2, 3, 4, 5, 4] },
  { srsKey: 't4-perf', toneId: 4, kind: 'perfect', label: 'Cadência Perfeita (Legetos em Vou)', isonIdx: 2, notes: [4, 3, 2, 1, 2] },
  { srsKey: 't4-fin', toneId: 4, kind: 'final', label: 'Cadência Final (Agia em Di)', isonIdx: 4, notes: [3, 4, 5, 4, 4] },
  // Plagal 1 (Tone 5)
  { srsKey: 't5-imp', toneId: 5, kind: 'imperfect', label: 'Cadência Imperfeita (em Ke)', isonIdx: 5, notes: [1, 3, 4, 5, 6, 5] },
  { srsKey: 't5-perf', toneId: 5, kind: 'perfect', label: 'Cadência Perfeita (em Pa)', isonIdx: 1, notes: [5, 4, 3, 2, 1] },
  { srsKey: 't5-fin', toneId: 5, kind: 'final', label: 'Cadência Final (em Pa)', isonIdx: 1, notes: [3, 2, 1, 0, 1] },
  // Plagal 2 (Tone 6)
  { srsKey: 't6-imp', toneId: 6, kind: 'imperfect', label: 'Cadência Imperfeita (em Di)', isonIdx: 4, notes: [1, 2, 3, 4, 5, 4] },
  { srsKey: 't6-perf', toneId: 6, kind: 'perfect', label: 'Cadência Perfeita (em Pa)', isonIdx: 1, notes: [4, 3, 2, 1, 2, 1] },
  { srsKey: 't6-fin', toneId: 6, kind: 'final', label: 'Cadência Final (em Pa)', isonIdx: 1, notes: [3, 2, 1, 0, 1] },
  // Grave / Varis (Tone 7)
  { srsKey: 't7-imp', toneId: 7, kind: 'imperfect', label: 'Cadência Imperfeita (em Di)', isonIdx: 4, notes: [3, 4, 5, 4] },
  { srsKey: 't7-perf', toneId: 7, kind: 'perfect', label: 'Cadência Perfeita (em Ga)', isonIdx: 3, notes: [4, 3, 2, 1, 2, 3] },
  { srsKey: 't7-fin', toneId: 7, kind: 'final', label: 'Cadência Final (em Ga)', isonIdx: 3, notes: [2, 1, 0, 1, 2, 3] },
  // Plagal 4 (Tone 8)
  { srsKey: 't8-imp', toneId: 8, kind: 'imperfect', label: 'Cadência Imperfeita (em Ga)', isonIdx: 3, notes: [0, 1, 2, 3, 4, 3] },
  { srsKey: 't8-perf', toneId: 8, kind: 'perfect', label: 'Cadência Perfeita (em Di)', isonIdx: 4, notes: [2, 3, 4, 5, 4] },
  { srsKey: 't8-fin', toneId: 8, kind: 'final', label: 'Cadência Final (em Ni)', isonIdx: 0, notes: [3, 2, 1, 0, 0] },
] as const;

export const EXPANDED_NEUME_SIGNS: readonly ExpandedSignDefinition[] = [
  { id: 'oligon_kentima', category: 'compound', name: 'Oligon + Kentima', description: 'Salto ascendente de +3 graus (quarta).', demoSeq: [1, 4], demoGenus: 'diatonic' },
  { id: 'ypsili_comp', category: 'compound', name: 'Oligon + Ypsili', description: 'Salto ascendente de +5 graus (sexta).', demoSeq: [0, 5], demoGenus: 'diatonic' },
  { id: 'yporroi_comp', category: 'compound', name: 'Yporroi', description: 'Dois graus descendentes ligados (-1, -1).', demoSeq: [4, 3, 2], demoGenus: 'diatonic' },
  { id: 'elaphron_comp', category: 'compound', name: 'Elaphron + Apostrophos', description: 'Salto descendente de -3 graus.', demoSeq: [4, 1], demoGenus: 'diatonic' },
  { id: 'digorgon', category: 'temporal', name: 'Digorgon', description: 'Divide 1 tempo em 3 notas rápidas (tercina).', demoSeq: [1, 2, 3, 4], demoGenus: 'diatonic', fast: true },
  { id: 'argon', category: 'temporal', name: 'Argon', description: 'Prolonga a nota em 2 tempos após pausa/ligadura.', demoSeq: [1, 2, 2], demoGenus: 'diatonic' },
  { id: 'koronis', category: 'temporal', name: 'Koronis', description: 'Fermata litúrgica em cadências solenes.', demoSeq: [2, 1, 1], demoGenus: 'diatonic' },
  { id: 'vareia', category: 'aphona', name: 'Vareia', description: 'Acento grave e peso expressivo na nota seguinte.', demoSeq: [4, 3, 2], demoGenus: 'diatonic' },
  { id: 'psifiston', category: 'aphona', name: 'Psifiston', description: 'Ênfase firme antes de movimento descendente.', demoSeq: [4, 3, 2, 1], demoGenus: 'diatonic' },
  { id: 'omalon', category: 'aphona', name: 'Omalon', description: 'Ondulação suave ligando duas notas vizinhas.', demoSeq: [3, 4, 3], demoGenus: 'diatonic' },
  { id: 'antikenoma', category: 'aphona', name: 'Antikenoma', description: 'Apoio elástico que prepara uma descida ligada.', demoSeq: [3, 2, 1], demoGenus: 'diatonic' },
  { id: 'fthora_dia', category: 'fthora', name: 'Fthora Diatônica', description: 'Restaura a escala diatônica 12-10-8-12-12-10-8.', demoSeq: [0, 1, 2, 3, 4, 5, 6, 7], demoGenus: 'diatonic' },
  { id: 'fthora_soft', category: 'fthora', name: 'Fthora Cromática Branda', description: 'Ativa escala 8-14-8 (2º Tom).', demoSeq: [0, 1, 2, 3, 4, 5, 6, 7], demoGenus: 'soft_chromatic' },
  { id: 'fthora_hard', category: 'fthora', name: 'Fthora Cromática Dura', description: 'Ativa escala 6-20-4 (2º Plagal / Ḥijāz).', demoSeq: [0, 1, 2, 3, 4, 5, 6, 7], demoGenus: 'hard_chromatic' },
  { id: 'fthora_enh', category: 'fthora', name: 'Fthora Enarmônica', description: 'Ativa Zo bemol fixo (3º Tom e Varis).', demoSeq: [0, 1, 2, 3, 4, 5, 6, 7], demoGenus: 'enharmonic' },
] as const;

export const ISOKRATIMA_DRILLS: readonly IsokratimaDrillDefinition[] = [
  {
    toneId: 1, fthoraLabel: 'Fthora Diatônica (Pa)', isonChoices: [1, 4, 5, 0],
    steps: [
      { noteIdx: 1, syllable: 'Ten-', targetIson: 1 }, { noteIdx: 2, syllable: 'do', targetIson: 1 },
      { noteIdx: 3, syllable: 'a', targetIson: 1 }, { noteIdx: 4, syllable: 'pe-', targetIson: 4 },
      { noteIdx: 5, syllable: 'dra', targetIson: 4 }, { noteIdx: 4, syllable: 'si-', targetIson: 4 },
      { noteIdx: 3, syllable: 'do', targetIson: 1 }, { noteIdx: 2, syllable: 'se-', targetIson: 1 },
      { noteIdx: 1, syllable: 'la-', targetIson: 1 }, { noteIdx: 1, syllable: 'da', targetIson: 1 },
    ],
  },
  {
    toneId: 2, fthoraLabel: 'Fthora Cromática Branda (Di)', isonChoices: [4, 2, 5, 1],
    steps: [
      { noteIdx: 4, syllable: 'Quan-', targetIson: 4 }, { noteIdx: 5, syllable: 'do', targetIson: 4 },
      { noteIdx: 4, syllable: 'des-', targetIson: 4 }, { noteIdx: 3, syllable: 'ces-', targetIson: 2 },
      { noteIdx: 2, syllable: 'te', targetIson: 2 }, { noteIdx: 3, syllable: 'à', targetIson: 2 },
      { noteIdx: 4, syllable: 'mor-', targetIson: 4 }, { noteIdx: 4, syllable: 'te', targetIson: 4 },
    ],
  },
  {
    toneId: 3, fthoraLabel: 'Fthora Enarmônica (Ga · Zo b)', isonChoices: [3, 1, 5, 0],
    steps: [
      { noteIdx: 3, syllable: 'A-', targetIson: 3 }, { noteIdx: 4, syllable: 'le-', targetIson: 3 },
      { noteIdx: 5, syllable: 'grem-', targetIson: 5 }, { noteIdx: 6, syllable: 'se', targetIson: 5 },
      { noteIdx: 5, syllable: 'os', targetIson: 5 }, { noteIdx: 4, syllable: 'céus', targetIson: 3 },
      { noteIdx: 3, syllable: 'ho-', targetIson: 3 }, { noteIdx: 3, syllable: 'je', targetIson: 3 },
    ],
  },
  {
    toneId: 4, fthoraLabel: 'Fthora Diatônica (Legetos/Agia)', isonChoices: [2, 4, 1, 0],
    steps: [
      { noteIdx: 2, syllable: 'Tendo', targetIson: 2 }, { noteIdx: 3, syllable: 'ou-', targetIson: 2 },
      { noteIdx: 4, syllable: 'vi-', targetIson: 4 }, { noteIdx: 5, syllable: 'do', targetIson: 4 },
      { noteIdx: 4, syllable: 'do', targetIson: 4 }, { noteIdx: 3, syllable: 'an-', targetIson: 2 },
      { noteIdx: 2, syllable: 'jo...', targetIson: 2 }, { noteIdx: 2, syllable: 'a', targetIson: 2 },
    ],
  },
  {
    toneId: 5, fthoraLabel: 'Fthora Diatônica (Pa / Ke)', isonChoices: [1, 4, 5, 0],
    steps: [
      { noteIdx: 1, syllable: 'Ao', targetIson: 1 }, { noteIdx: 2, syllable: 'Ver-', targetIson: 1 },
      { noteIdx: 4, syllable: 'bo', targetIson: 4 }, { noteIdx: 5, syllable: 'co-', targetIson: 5 },
      { noteIdx: 5, syllable: 'e-', targetIson: 5 }, { noteIdx: 4, syllable: 'ter-', targetIson: 4 },
      { noteIdx: 2, syllable: 'no', targetIson: 1 }, { noteIdx: 1, syllable: 'com...', targetIson: 1 },
    ],
  },
  {
    toneId: 6, fthoraLabel: 'Fthora Cromática Dura (Pa · Ḥijāz)', isonChoices: [1, 4, 5, 0],
    steps: [
      { noteIdx: 1, syllable: 'As', targetIson: 1 }, { noteIdx: 2, syllable: 'po-', targetIson: 1 },
      { noteIdx: 3, syllable: 'tên-', targetIson: 1 }, { noteIdx: 4, syllable: 'cias', targetIson: 4 },
      { noteIdx: 5, syllable: 'an-', targetIson: 4 }, { noteIdx: 4, syllable: 'gé-', targetIson: 4 },
      { noteIdx: 3, syllable: 'li-', targetIson: 1 }, { noteIdx: 2, syllable: 'cas', targetIson: 1 },
      { noteIdx: 1, syllable: 'no...', targetIson: 1 },
    ],
  },
  {
    toneId: 7, fthoraLabel: 'Fthora Enarmônica (Ga) / Zo Grave', isonChoices: [3, 0, 1, 5],
    steps: [
      { noteIdx: 3, syllable: 'Des-', targetIson: 3 }, { noteIdx: 2, syllable: 'tru-', targetIson: 3 },
      { noteIdx: 1, syllable: 'ís-', targetIson: 0 }, { noteIdx: 0, syllable: 'te', targetIson: 0 },
      { noteIdx: 1, syllable: 'a', targetIson: 0 }, { noteIdx: 2, syllable: 'mor-', targetIson: 3 },
      { noteIdx: 3, syllable: 'te...', targetIson: 3 },
    ],
  },
  {
    toneId: 8, fthoraLabel: 'Fthora Diatônica (Ni · Rast)', isonChoices: [0, 3, 4, 1],
    steps: [
      { noteIdx: 0, syllable: 'Das', targetIson: 0 }, { noteIdx: 1, syllable: 'al-', targetIson: 0 },
      { noteIdx: 2, syllable: 'tu-', targetIson: 0 }, { noteIdx: 3, syllable: 'ras', targetIson: 3 },
      { noteIdx: 4, syllable: 'des-', targetIson: 4 }, { noteIdx: 3, syllable: 'ces-', targetIson: 3 },
      { noteIdx: 2, syllable: 'te,', targetIson: 0 }, { noteIdx: 1, syllable: 'ó', targetIson: 0 },
      { noteIdx: 0, syllable: 'bom...', targetIson: 0 },
    ],
  },
] as const;

export function inferNeumeBetween(prevIdx: number, nextIdx: number): string {
  const diff = nextIdx - prevIdx;
  if (diff === 0) return 'ison';
  if (diff === 1) return 'oligon';
  if (diff === 2) return 'kentima';
  if (diff >= 3) return 'oligon_kentima';
  if (diff === -1) return 'apostrophos';
  return 'elaphron';
}

export function generateParallagiPhrase(baseIdx: number, length = 8): number[] {
  const notes: number[] = [baseIdx];
  const deltas = [-2, -1, 0, 1, 1, 2];
  for (let i = 1; i < length; i++) {
    const prev = notes[i - 1];
    const step = deltas[Math.floor(Math.random() * deltas.length)];
    notes.push(Math.max(0, Math.min(7, prev + step)));
  }
  return notes;
}

export function buildAnchorCatalog32(): AnchorPieceMetadata[] {
  const templates: { slug: AnchorPieceSlug; title: string; style: ChantStyle }[] = [
    { slug: 'apolytikion', title: 'Apolytikion da Ressurreição', style: 'heirmologic' },
    { slug: 'kekragarion', title: 'Senhor, a Ti clamei (Kekragarion)', style: 'sticheraric' },
    { slug: 'sticheron', title: 'Estiquira da Ressurreição', style: 'sticheraric' },
    { slug: 'prokeimenon', title: 'Prokeimenon Dominical', style: 'recitative_modal' },
  ];
  const tones: (1 | 2 | 3 | 4 | 5 | 6 | 7 | 8)[] = [1, 2, 3, 4, 5, 6, 7, 8];
  const out: AnchorPieceMetadata[] = [];
  for (const toneId of tones) {
    for (const tpl of templates) {
      out.push({
        id: `tone-${toneId}-${tpl.slug}`,
        toneId,
        slug: tpl.slug,
        title: `${tpl.title} (Tom ${toneId})`,
        style: tpl.style,
        r2AudioKey: `octoechos/ref/tone-${toneId}/${tpl.slug}.opus`,
        byzHtmlPath: `scores/tone-${toneId}/${tpl.slug}.byz.html`,
      });
    }
  }
  return out;
}
