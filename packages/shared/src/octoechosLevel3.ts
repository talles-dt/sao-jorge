import type { Genus, OctoechosLevel } from './octoechos';

export type LiturgicalBook = 'Horologion' | 'Octoechos' | 'Menaion' | 'Triodion' | 'Pentecostarion';
export type TypikonScenario = 'ordinary' | 'saint' | 'lent' | 'pascha';

export interface ModulationStep {
  noteIdx: number;
  genus: Genus;
  isonIdx: number;
  label: string;
  tag: string;
}

export interface AutomelonDefinition {
  key: string;
  title: string;
  badge: string;
  genus: Genus;
  reciteIdx: number;
  cadenceSeq: readonly number[];
  rule: string;
}

export interface ProsodyToken {
  word: string;
  stressed: boolean;
  isClauseEnd: boolean;
}

export interface TypikonRow {
  part: string;
  book: LiturgicalBook;
  detail: string;
}

export interface TypikonQuizQuestion {
  id: string;
  question: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
}

export interface CertificationMilestone {
  level: OctoechosLevel;
  milestoneKey: string;
  label: string;
}

export const MODULATION_DEMO_PHRASE: readonly ModulationStep[] = [
  { noteIdx: 1, genus: 'diatonic', isonIdx: 1, label: 'Pa', tag: 'Diatônico' },
  { noteIdx: 2, genus: 'diatonic', isonIdx: 1, label: 'Vou', tag: '' },
  { noteIdx: 3, genus: 'diatonic', isonIdx: 1, label: 'Ga', tag: '' },
  { noteIdx: 4, genus: 'diatonic', isonIdx: 4, label: 'Di', tag: 'Fthora Ḥijāz →' },
  { noteIdx: 3, genus: 'hard_chromatic', isonIdx: 1, label: 'Ga', tag: 'Crom. Duro' },
  { noteIdx: 2, genus: 'hard_chromatic', isonIdx: 1, label: 'Vou (+20m)', tag: '' },
  { noteIdx: 1, genus: 'hard_chromatic', isonIdx: 1, label: 'Pa', tag: '← Fthora Diat.' },
  { noteIdx: 2, genus: 'diatonic', isonIdx: 1, label: 'Vou', tag: 'Retorno' },
  { noteIdx: 1, genus: 'diatonic', isonIdx: 1, label: 'Pa', tag: 'Final' },
] as const;

export function applyMoriaAttractions(baseScale: readonly number[], offsets: readonly number[]): number[] {
  return baseScale.map((moria, idx) => (idx < offsets.length ? moria + offsets[idx] : moria));
}

export const AUTOMELA_CATALOG: readonly AutomelonDefinition[] = [
  {
    key: 'efrata',
    title: 'Modelo: Casa de Efrata (Οἶκος τοῦ Ἐφραθᾶ)',
    badge: '2º Tom · Cromático Brando',
    genus: 'soft_chromatic',
    reciteIdx: 4,
    cadenceSeq: [5, 4, 3, 2, 3, 4],
    rule: 'Cláusulas curtas de recitação em Di com apoio tônico na penúltima sílaba antes da cadência em Di ou Vou.',
  },
  {
    key: 'madeiro',
    title: 'Modelo: Quando do madeiro (Ὅτε ἐκ τοῦ ξύλου)',
    badge: '2º Tom · Cromático Brando',
    genus: 'soft_chromatic',
    reciteIdx: 4,
    cadenceSeq: [4, 5, 4, 3, 2],
    rule: 'Absorve sílabas extras na nota de recitação em Di e alinha a tônica principal ao pico em Ke antes de repousar em Vou.',
  },
  {
    key: 'alegria',
    title: 'Modelo: Alegria das ordens celestes (Χαίροις ἀσκητικῶν)',
    badge: '1º Plagal · Diatônico',
    genus: 'diatonic',
    reciteIdx: 3,
    cadenceSeq: [4, 5, 4, 3, 2, 1],
    rule: 'Muito usado em estiquiras de santos em português; recita em Ga/Di e desce em grau conjunto até Pa.',
  },
  {
    key: 'valente',
    title: 'Modelo: Como valente entre os mártires (Ὡς γενναῖον ἐν μάρτυσιν)',
    badge: '4º Tom · Diatônico (Agia)',
    genus: 'diatonic',
    reciteIdx: 4,
    cadenceSeq: [5, 6, 5, 4, 3, 4],
    rule: 'Linha incisiva em Di com elevação para Zo/Ke nas tônicas fortes e cadência firme em Di.',
  },
] as const;

export function analyzePortugueseProsody(text: string): ProsodyToken[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.map((word, idx) => {
    const hasAccent = /[áéíóúâêôãõ]/i.test(word);
    const isClauseEnd = /[,.;:!?]$/.test(word) || idx === words.length - 1;
    const stressed = hasAccent || isClauseEnd || (word.length >= 5 && idx % 2 === 1);
    return { word, stressed, isClauseEnd };
  });
}

export function buildTypikonServiceSheet(toneId: number, scenario: TypikonScenario): TypikonRow[] {
  return [
    {
      part: 'Salmo 103 (Prefatório) e Grande Ladainha',
      book: 'Horologion',
      detail: 'Recitativo estável (Nível 1) e respostas fixas.',
    },
    {
      part: 'Senhor, a Ti clamei (Kekragarion) + 10 Estiquiras',
      book: scenario === 'pascha' ? 'Pentecostarion' : 'Octoechos',
      detail:
        scenario === 'ordinary'
          ? `Tom ${toneId}: 7 estiquiras da Ressurreição (Octoechos) + 3 do santo do dia (Menaion).`
          : scenario === 'saint'
            ? `Tom ${toneId}: 6 estiquiras da Ressurreição (Octoechos) + 4 do santo festejado (Menaion).`
            : scenario === 'lent'
              ? `Tom ${toneId}: 6 da Ressurreição (Octoechos) + 4 do domingo quaresmal (Triodion).`
              : 'Estiquiras pascais do Pentecostarion no tom designado para o domingo.',
    },
    {
      part: 'Glória (Doxastikon) e Agora e sempre (Theotokion Dogmático)',
      book:
        scenario === 'saint'
          ? 'Menaion'
          : scenario === 'lent'
            ? 'Triodion'
            : scenario === 'pascha'
              ? 'Pentecostarion'
              : 'Octoechos',
      detail:
        scenario === 'ordinary'
          ? `Theotokion Dogmático no Tom ${toneId} (Octoechos).`
          : scenario === 'saint'
            ? `Doxastikon do santo (Menaion) + Theotokion Dogmático no Tom ${toneId} (Octoechos).`
            : scenario === 'lent'
              ? `Doxastikon do Triodion + Theotokion Dogmático no Tom ${toneId} (Octoechos).`
              : 'Doxastikon e Theotokion próprios do Pentecostarion.',
    },
    {
      part: 'Ó Luz Serena (Phos Hilaron) e Prokeimenon de Sábado ("O Senhor reinou")',
      book: 'Horologion',
      detail: 'Canto fixo das Vésperas Grandes.',
    },
    {
      part: 'Apolytikia (Tropários de Despedida) e Katavasias nas Matinas',
      book: scenario === 'pascha' ? 'Pentecostarion' : 'Octoechos',
      detail:
        scenario === 'ordinary'
          ? `Apolytikion da Ressurreição (Tom ${toneId}) + Apolytikion do santo (Menaion) + Theotokion.`
          : scenario === 'saint'
            ? `Apolytikion da Ressurreição (Tom ${toneId}) + Tropário do santo festejado (Menaion) + Theotokion no tom do santo.`
            : scenario === 'lent'
              ? `Apolytikion da Ressurreição (Tom ${toneId}) + Tropário do Triodion + Katavasias "Abrirei minha boca".`
              : 'Cristo Ressuscitou + Tropário Pascal do Pentecostarion + Katavasias da Páscoa.',
    },
  ];
}

export const TYPIKON_QUIZ_QUESTIONS: readonly TypikonQuizQuestion[] = [
  {
    id: 'tq-1',
    question: 'Em um Domingo Comum, como se dividem normalmente as 10 estiquiras em "Senhor, a Ti clamei" nas Vésperas Grandes?',
    options: [
      '7 da Ressurreição (Octoechos) + 3 do santo do dia (Menaion)',
      'Apenas 4 da Ressurreição',
      '6 do Menaion e 4 do Triodion',
      'Nenhuma, passa direto ao Prokeimenon',
    ],
    correctIndex: 0,
    explanation: 'Nas Vésperas Grandes de sábado cantam-se 10 estiquiras: 7 do Octoechos + 3 do Menaion (ou 6 + 4 em festas mais solenes).',
  },
  {
    id: 'tq-2',
    question: 'Qual livro fornece o Theotokion Dogmático cantado após "Glória... Agora e sempre..." nas Vésperas Grandes de um Domingo Comum?',
    options: ['Horologion', 'Octoechos (no Tom da Semana)', 'Pentecostarion', 'Apostolos'],
    correctIndex: 1,
    explanation: 'O Theotokion Dogmático vem do Octoechos, sempre no Tom da Semana que se inicia nas Vésperas de sábado.',
  },
  {
    id: 'tq-3',
    question: 'Nos domingos da Grande Quaresma, qual livro se cruza obrigatoriamente com o Octoechos para as estiquiras e o Doxastikon?',
    options: ['Pentecostarion', 'Triodion', 'Apenas o Horologion', 'Euchologion'],
    correctIndex: 1,
    explanation: 'O Triodion rege a Pré-Quaresma e a Grande Quaresma, fornecendo o Doxastikon e as estiquiras próprias do domingo quaresmal.',
  },
  {
    id: 'tq-4',
    question: 'Na Semana Luminosa (Páscoa), qual livro substitui o ciclo comum do Octoechos?',
    options: ['Menaion', 'Triodion', 'Pentecostarion', 'Salmos graduais'],
    correctIndex: 2,
    explanation: 'Na Semana Luminosa todo o ofício vem do Pentecostarion, percorrendo os tons de forma especial até o Domingo de Tomé.',
  },
] as const;

export const CERTIFICATION_MILESTONES: readonly CertificationMilestone[] = [
  { level: 'reader', milestoneKey: 'epistle_hexapsalmos', label: 'Nível 1 (Leitor): Epístola + Hexapsalmos em recitativo estável' },
  { level: 'cantor_functional', milestoneKey: 'eight_tones_anchor', label: 'Nível 2 (Cantor Funcional): Pacote Âncora nos 8 Tons + Isokratima' },
  { level: 'cantor_autonomous', milestoneKey: 'typikon_prosomion', label: 'Nível 3 (Cantor Autônomo): Typikon + Prosomion inédito em português' },
] as const;
