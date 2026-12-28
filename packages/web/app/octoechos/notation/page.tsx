"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EXPANDED_NEUME_SIGNS } from "@sao-jorge/shared";
import { IsonSynthEngine } from "@/components/octoechos/audio/isonSynth";

const LOCALSTORAGE_KEY = "sao_jorge_octoechos_n2_neume";

type Rating = "again" | "hard" | "good" | "easy";

interface LocalCard {
  queue: string;
  ease: number;
  interval: number;
  reps: number;
  dueAt: string;
  lastRating: Rating;
}

interface ExpandedSign {
  id: string;
  category: "compound" | "temporal" | "aphona" | "fthora";
  name: string;
  description: string;
  demoSeq: readonly number[];
  demoGenus: keyof typeof GENUS_SCALES;
  fast?: boolean;
}

const GENUS_SCALES: Record<string, readonly number[]> = {
  diatonic: [0, 12, 22, 30, 42, 54, 64, 72],
  soft_chromatic: [0, 8, 22, 30, 42, 50, 64, 72],
  hard_chromatic: [0, 6, 26, 30, 42, 48, 68, 72],
  enharmonic: [0, 12, 24, 30, 42, 54, 60, 72],
};

const TONES: Array<{
  id: number;
  short: string;
  name: string;
  genus: keyof typeof GENUS_SCALES;
  genusLabel: string;
  baseIdx: number;
  baseName: string;
}> = [
  { id: 1, short: "1º Tom", name: "1º Tom (Autêntico)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 1, baseName: "Pa" },
  { id: 2, short: "2º Tom", name: "2º Tom (Autêntico)", genus: "soft_chromatic", genusLabel: "Cromático Brando", baseIdx: 4, baseName: "Di" },
  { id: 3, short: "3º Tom", name: "3º Tom (Autêntico)", genus: "enharmonic", genusLabel: "Enarmônico", baseIdx: 3, baseName: "Ga" },
  { id: 4, short: "4º Tom", name: "4º Tom (Autêntico)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 2, baseName: "Vou" },
  { id: 5, short: "1º Plagal", name: "1º Tom Plagal (Tom 5)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 1, baseName: "Pa" },
  { id: 6, short: "2º Plagal", name: "2º Tom Plagal (Tom 6)", genus: "hard_chromatic", genusLabel: "Cromático Duro", baseIdx: 1, baseName: "Pa" },
  { id: 7, short: "Grave (Varis)", name: "Tom Grave / Varis (Tom 7)", genus: "enharmonic", genusLabel: "Enarmônico / Diatônico", baseIdx: 3, baseName: "Ga" },
  { id: 8, short: "4º Plagal", name: "4º Tom Plagal (Tom 8)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 0, baseName: "Ni" },
];

const NOTE_NAMES: readonly string[] = ["Ni", "Pa", "Vou", "Ga", "Di", "Ke", "Zo", "Ni'"];

function moriaToHz(baseNiHz: number, moria: number): number {
  return baseNiHz * Math.pow(2, moria / 72);
}

export default function NotationPage() {
  const engineRef = useRef<IsonSynthEngine | null>(null);
  const [toneId, setToneId] = useState(1);
  const [baseNiHz, setBaseNiHz] = useState(261.63);
  const [filter, setFilter] = useState<"all" | "compound" | "temporal" | "aphona" | "fthora">("all");
  const [localCards, setLocalCards] = useState<Record<string, LocalCard>>({});
  const rafRef = useRef<number | null>(null);

  const activeTone = TONES.find((t) => t.id === toneId) ?? TONES[0];
  const signs = EXPANDED_NEUME_SIGNS.filter((s) => filter === "all" || s.category === filter);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCALSTORAGE_KEY);
      if (raw) setLocalCards(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(localCards));
    } catch { /* ignore */ }
  }, [localCards]);

  useEffect(() => {
    engineRef.current = new IsonSynthEngine();
    return () => {
      engineRef.current?.stopIson();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const scale = GENUS_SCALES[activeTone.genus];

  const applySm2 = useCallback((key: string, rating: Rating) => {
    const qMap = { again: 1, hard: 3, good: 4, easy: 5 };
    const q = qMap[rating];
    const prev = localCards[key] ?? { queue: "neume", ease: 2.5, interval: 0, reps: 0, dueAt: new Date().toISOString(), lastRating: "good" };
    let reps = prev.reps;
    let interval = prev.interval;
    let ease = prev.ease;
    if (q < 3) {
      reps = 0;
      interval = 1;
    } else {
      if (reps === 0) interval = 1;
      else if (reps === 1) interval = 6;
      else interval = Math.round(interval * ease);
      reps += 1;
    }
    ease = Math.max(1.3, Number((ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)));
    const dueAt = new Date(Date.now() + interval * 86400000).toISOString();
    setLocalCards((cards) => ({ ...cards, [key]: { queue: "neume", ease, interval, reps, dueAt, lastRating: rating } }));
    void fetch("/api/octoechos/srs/review", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardKey: key, queue: "neume" as const, rating }),
    }).catch(() => { /* sem sessão — mantém no localStorage */ });
  }, [localCards]);

  const playDemo = (sign: ExpandedSign) => {
    engineRef.current?.stopIson();
    const seq = sign.demoSeq;
    const stepMs = sign.fast ? 180 : 300;
    seq.forEach((nIdx, i) => {
      const t = setTimeout(() => {
        engineRef.current?.playVocalNote(moriaToHz(baseNiHz, scale[nIdx]), stepMs / 1000 * 1.15, 0.23);
      }, i * stepMs);
      rafRef.current = window.setTimeout(() => clearTimeout(t), seq.length * stepMs + 1000);
    });
  };

  const categoryLabels: Record<string, string> = {
    compound: "Saltos Compostos",
    temporal: "Temporais",
    aphona: "Aphona",
    fthora: "Fthorai",
  };

  const toneBtnClass = (active: boolean) =>
    `rounded-md border px-2 py-2 text-left transition ${active ? 'border-lit-gold bg-lit-red text-[#f0e6d2] shadow' : 'border-lit-muted/40 bg-lit-bg text-lit-text hover:border-lit-gold'}`;

  const catBtnClass = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-xs transition ${active ? 'bg-lit-red font-semibold text-[#f0e6d2]' : 'border border-lit-bg/25 bg-white/80 font-medium text-lit-bg hover:border-lit-gold'}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="sticky top-0 z-50 bg-[#8b1a1e] text-[#f0e6d2] shadow-lg mb-6">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-bold tracking-wide">
            <span className="text-xl">☩</span>
            <span>São Jorge</span>
            <span className="ml-2 hidden rounded bg-[#5c1013]/80 px-2 py-0.5 font-ui text-xs font-medium text-[#f0e6d2]/90 sm:inline">
              Octoechos · Etapa 2 — Fthorai & Notação
            </span>
          </div>
        </div>
      </nav>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-lit-gold sm:text-2xl">Catálogo Expandido do Nível 2</h1>
          <p className="font-ui text-xs text-lit-text-secondary">Saltos compostos (Módulo 7), temporais compostos, aphona expressivos e fthorai modais (Módulo 8).</p>
        </div>
      </header>

      <div className="mb-6 rounded-md border border-lit-gold/40 bg-[#151210] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 font-ui">
          <span className="text-xs font-semibold uppercase tracking-wider text-lit-gold">Tom Ativo</span>
          <div className="flex gap-3 text-xs text-lit-text-secondary">
            <label className="flex items-center gap-2">
              <span>Ni Base:</span>
              <input
                type="range"
                min="196"
                max="320"
                step="1"
                value={baseNiHz}
                onChange={(e) => setBaseNiHz(parseFloat(e.target.value) || 261.63)}
                className="w-24"
              />
              <span className="font-mono text-lit-gold">{Math.round(baseNiHz)} Hz</span>
            </label>
          </div>
        </div>
        <div id="global-tone-bar" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8 font-ui">
          {TONES.map((t) => {
            const active = t.id === toneId;
            return (
              <button key={t.id} onClick={() => setToneId(t.id)} className={toneBtnClass(active)}>
                <div className="font-display text-xs font-bold">{t.short}</div>
                <div className={`truncate text-[10px] ${active ? 'text-lit-gold' : 'text-lit-text-secondary'}`}>
                  {t.baseName} · {t.genusLabel.split(" ")[0]}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card-liturgical">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lit-gold/30 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-lit-bg">{activeTone.name} · Sinais Expandidos</h2>
            <p className="rubric mt-1">Clique em um sinal para ouvir sua demonstração em 72 moria no gênero do tom ativo.</p>
          </div>
          <div className="flex flex-wrap gap-1.5 font-ui">
            {(["all", "compound", "temporal", "aphona", "fthora"] as const).map((cat) => (
              <button key={cat} onClick={() => setFilter(cat)} className={catBtnClass(filter === cat)}>
                {categoryLabels[cat]}
              </button>
            ))}
          </div>
        </div>

        <div id="expanded-neume-grid" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 font-ui">
          {signs.map((s) => {
            const srs = localCards[s.id];
            return (
              <button key={s.id} onClick={() => { playDemo(s); applySm2(s.id, "good"); }} className="lit-card flex flex-col justify-between rounded-md border border-lit-gold/40 bg-white/85 p-3.5 text-left hover:border-lit-red">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-lit-bg rounded bg-white/30 px-2 py-0.5 text-[10px] font-semibold uppercase text-lit-rubric">{s.category}</span>
                  </div>
                  <div className="mt-2 font-display text-sm font-bold text-lit-bg">{s.name}</div>
                  <p className="mt-1 text-xs text-lit-bg/75">{s.description}</p>
                  {srs ? (
                    <p className="mt-2 text-[10px] text-lit-muted">Última revisão: {srs.lastRating} · próxima em {srs.interval}d</p>
                  ) : null}
                </div>
                <div className="mt-3 text-[11px] font-semibold text-lit-rubric">Clique para ouvir em 72 moria</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 card-dark-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-lit-gold">Estado das Filas SRS (SM-2)</h3>
            <p className="font-ui text-xs text-lit-text-secondary">Sincroniza com a tabela octoechos_srs_cards no D1 quando integrado ao sao-jorge.</p>
          </div>
          <button onClick={() => setLocalCards({})} className="rounded-md border border-lit-muted/50 bg-lit-bg px-3 py-1.5 font-ui text-xs text-lit-text-secondary hover:border-lit-gold">
            Limpar Histórico Local
          </button>
        </div>
        <div id="srs-summary-cards" className="mt-3 grid gap-3 sm:grid-cols-3 font-ui">
          {[
            { id: "neume" as const, label: "Fila: Neumas & Fthorai" },
            { id: "ear_tone" as const, label: "Fila: Tons de Ouvido" },
            { id: "cadence" as const, label: "Fila: Cadências" },
          ].map((q) => {
            const qCards = Object.values(localCards).filter((c) => c.queue === q.id);
            const avgEase = qCards.length ? (qCards.reduce((a, b) => a + b.ease, 0) / qCards.length).toFixed(2) : "2.50";
            return (
              <div key={q.id} className="rounded-md border border-lit-gold/25 bg-lit-bg p-3.5">
                <div className="text-xs font-semibold text-lit-gold">{q.label}</div>
                <div className="mt-1 font-mono text-lg font-bold text-lit-parchment">{qCards.length} registrados</div>
                <div className="text-[11px] text-lit-text-secondary">Fator médio SM-2: {avgEase}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
