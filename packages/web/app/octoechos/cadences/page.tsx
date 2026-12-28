"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OCTOECHOS_CADENCES } from "@sao-jorge/shared";
import { IsonSynthEngine } from "@/components/octoechos/audio/isonSynth";

const LOCALSTORAGE_KEY = "sao_jorge_octoechos_n2_srs";

type Rating = "again" | "hard" | "good" | "easy";

interface LocalCard {
  queue: string;
  ease: number;
  interval: number;
  reps: number;
  dueAt: string;
  lastRating: Rating;
}

interface ToneCadence {
  srsKey: string;
  toneId: number;
  kind: "imperfect" | "perfect" | "final";
  label: string;
  isonIdx: number;
  notes: readonly number[];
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
  cadences: ToneCadence[];
}> = [
  { id: 1, short: "1º Tom", name: "1º Tom (Autêntico)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 1, baseName: "Pa", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 1) },
  { id: 2, short: "2º Tom", name: "2º Tom (Autêntico)", genus: "soft_chromatic", genusLabel: "Cromático Brando", baseIdx: 4, baseName: "Di", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 2) },
  { id: 3, short: "3º Tom", name: "3º Tom (Autêntico)", genus: "enharmonic", genusLabel: "Enarmônico", baseIdx: 3, baseName: "Ga", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 3) },
  { id: 4, short: "4º Tom", name: "4º Tom (Autêntico)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 2, baseName: "Vou", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 4) },
  { id: 5, short: "1º Plagal", name: "1º Tom Plagal (Tom 5)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 1, baseName: "Pa", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 5) },
  { id: 6, short: "2º Plagal", name: "2º Tom Plagal (Tom 6)", genus: "hard_chromatic", genusLabel: "Cromático Duro", baseIdx: 1, baseName: "Pa", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 6) },
  { id: 7, short: "Grave (Varis)", name: "Tom Grave / Varis (Tom 7)", genus: "enharmonic", genusLabel: "Enarmônico / Diatônico", baseIdx: 3, baseName: "Ga", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 7) },
  { id: 8, short: "4º Plagal", name: "4º Tom Plagal (Tom 8)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 0, baseName: "Ni", cadences: OCTOECHOS_CADENCES.filter((c) => c.toneId === 8) },
];

const NOTE_NAMES: readonly string[] = ["Ni", "Pa", "Vou", "Ga", "Di", "Ke", "Zo", "Ni'"];

function moriaToHz(baseNiHz: number, moria: number): number {
  return baseNiHz * Math.pow(2, moria / 72);
}

function inferNeumeKey(prevIdx: number, curIdx: number): string {
  const d = curIdx - prevIdx;
  if (d === 0) return "ison";
  if (d === 1) return "oligon";
  if (d === 2) return "kentima";
  if (d >= 3) return "oligon_kentima";
  if (d === -1) return "apostrophos";
  return "elaphron";
}

const NEUME_SVGS: Record<string, string> = {
  ison: '<svg viewBox="0 0 60 36" class="h-9 w-14 stroke-current fill-none" stroke-width="3.5" stroke-linecap="round"><path d="M12 22 C22 14, 34 14, 44 20 C48 22, 50 18, 52 15"/></svg>',
  oligon: '<svg viewBox="0 0 60 36" class="h-9 w-14 stroke-current fill-none" stroke-width="4" stroke-linecap="round"><path d="M12 20 L48 20"/></svg>',
  kentima: '<svg viewBox="0 0 60 36" class="h-9 w-14 stroke-current fill-none" stroke-width="3.5" stroke-linecap="round"><path d="M14 25 L46 25"/><path d="M30 8 L30 17" stroke-width="4.5"/></svg>',
  oligon_kentima: '<svg viewBox="0 0 60 36" class="h-9 w-14 stroke-current fill-none" stroke-width="3.5" stroke-linecap="round"><path d="M12 24 L48 24"/><path d="M42 9 L42 18" stroke-width="4.5"/></svg>',
  apostrophos: '<svg viewBox="0 0 60 36" class="h-9 w-14 stroke-current fill-none" stroke-width="3.5" stroke-linecap="round"><path d="M26 10 C38 12, 38 25, 22 27"/></svg>',
  elaphron: '<svg viewBox="0 0 60 36" class="h-9 w-14 stroke-current fill-none" stroke-width="3.5" stroke-linecap="round"><path d="M16 14 C24 26, 36 26, 44 14"/></svg>',
};

export default function CadencesPage() {
  const engineRef = useRef<IsonSynthEngine | null>(null);
  const [toneId, setToneId] = useState(1);
  const [baseNiHz, setBaseNiHz] = useState(261.63);
  const [localCards, setLocalCards] = useState<Record<string, LocalCard>>({});
  const [activeTone, setActiveTone] = useState<typeof TONES[number]>(TONES[0]);
  const rafRef = useRef<number | null>(null);

  const scale = GENUS_SCALES[activeTone.genus];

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
    setActiveTone(TONES.find((t) => t.id === toneId) ?? TONES[0]);
  }, [toneId]);

  useEffect(() => {
    engineRef.current = new IsonSynthEngine();
    return () => {
      engineRef.current?.stopIson();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const applySm2 = useCallback((key: string, rating: Rating) => {
    const qMap = { again: 1, hard: 3, good: 4, easy: 5 };
    const q = qMap[rating];
    const prev = localCards[key] ?? { queue: "cadence", ease: 2.5, interval: 0, reps: 0, dueAt: new Date().toISOString(), lastRating: "good" };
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
    setLocalCards((cards) => ({ ...cards, [key]: { queue: "cadence", ease, interval, reps, dueAt, lastRating: rating } }));
    void fetch("/api/octoechos/srs/review", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardKey: key, queue: "cadence" as const, rating }),
    }).catch(() => { /* sem sessão — mantém no localStorage */ });
  }, [localCards]);

  const playCadence = (cad: ToneCadence) => {
    engineRef.current?.stopIson();
    engineRef.current?.startOrUpdateIson(baseNiHz, cad.isonIdx);
    cad.notes.forEach((nIdx, i) => {
      const t = setTimeout(() => {
        engineRef.current?.playVocalNote(moriaToHz(baseNiHz, scale[nIdx]), 0.48);
      }, i * 420);
      rafRef.current = window.setTimeout(() => clearTimeout(t), cad.notes.length * 420 + 1000);
    });
    const stopT = setTimeout(() => engineRef.current?.stopIson(), cad.notes.length * 420 + 600);
    rafRef.current = window.setTimeout(() => clearTimeout(stopT), cad.notes.length * 420 + 1200);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="sticky top-0 z-50 bg-[#8b1a1e] text-[#f0e6d2] shadow-lg mb-6">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-bold tracking-wide">
            <span className="text-xl">☩</span>
            <span>São Jorge</span>
            <span className="ml-2 hidden rounded bg-[#5c1013]/80 px-2 py-0.5 font-ui text-xs font-medium text-[#f0e6d2]/90 sm:inline">
              Octoechos · Etapa 2 — Cadências
            </span>
          </div>
        </div>
      </nav>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-lit-gold sm:text-2xl">24 Cadências nos 8 Tons</h1>
          <p className="font-ui text-xs text-lit-text-secondary">Ouça cada cadência com o ison ativo e registre seu domínio na fila SRS de cadências.</p>
        </div>
        <button
          onClick={() => engineRef.current?.stopIson()}
          className="rounded-md border border-lit-bg/25 bg-white/80 px-3 py-1.5 font-ui text-xs font-semibold text-lit-bg hover:border-lit-red"
        >
          Parar Áudio
        </button>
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
              <button key={t.id} onClick={() => setToneId(t.id)}
                className={`rounded-md border px-2 py-2 text-left transition ${active ? "border-lit-gold bg-lit-red text-[#f0e6d2] shadow" : "border-lit-muted/40 bg-lit-bg text-lit-text hover:border-lit-gold"}`}>
                <div className="font-display text-xs font-bold">{t.short}</div>
                <div className={`truncate text-[10px] ${active ? "text-lit-gold" : "text-lit-text-secondary"}`}>
                  {t.baseName} · {t.genusLabel.split(" ")[0]}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card-liturgical space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-lit-gold/30 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-lit-bg">{activeTone.name}</h2>
              <span className="tone-badge">{activeTone.genusLabel}</span>
            </div>
            <p className="rubric mt-1">Cadências:          {activeTone.cadences.map((c: ToneCadence) => c.kind).join(", ")}</p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {activeTone.cadences.map((cad: ToneCadence) => {
            const srs = localCards[cad.srsKey];
            const cells = cad.notes.map((nIdx: number, i: number) => {
              const nk = i === 0 ? "ison" : inferNeumeKey(cad.notes[i - 1], nIdx);
              return (
                <div key={`cad-${cad.srsKey}-${i}`} className="flex min-w-[54px] flex-col items-center rounded border border-lit-gold/35 bg-lit-parchment px-2 py-1.5 transition">
                  <div dangerouslySetInnerHTML={{ __html: NEUME_SVGS[nk] }} className="text-lit-bg" />
                  <div className="font-display text-xs font-bold text-lit-rubric">{NOTE_NAMES[nIdx]}</div>
                </div>
              );
            });
            return (
              <div key={cad.srsKey} className="rounded-md border border-lit-gold/40 bg-white/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-lit-bg">{cad.label}</h3>
                    <div className="font-ui text-xs text-lit-bg/70">
                      Ison da cadência: <strong className="text-lit-rubric">{NOTE_NAMES[cad.isonIdx]}</strong>
                      {srs && <span> · Próxima revisão em {srs.interval}d</span>}
                    </div>
                  </div>
                  <button onClick={() => playCadence(cad)} className="rounded-md bg-lit-red px-3.5 py-1.5 font-ui text-xs font-semibold text-[#f0e6d2] hover:bg-lit-red-dark">
                    Ouvir com Ison ({NOTE_NAMES[cad.isonIdx]})
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">{cells}</div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-lit-gold/25 pt-2.5 font-ui text-xs">
                  <span className="mr-1 text-lit-bg/70">Registrar no SRS:</span>
                  {["again", "hard", "good", "easy"].map((rating) => {
                    let ratingLabel = "Bom";
                    let ratingClass = "rounded border border-emerald-700/40 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100";
                    if (rating === "again") { ratingLabel = "Errei"; ratingClass = "rounded border border-rose-500/40 bg-rose-50 px-2.5 py-1 font-semibold text-lit-rubric hover:bg-rose-100"; }
                    else if (rating === "hard") { ratingLabel = "Difícil"; ratingClass = "rounded border border-amber-600/40 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"; }
                    else if (rating === "easy") { ratingLabel = "Fácil"; ratingClass = "rounded border border-lit-gold-dark/50 bg-lit-gold/25 px-2.5 py-1 font-semibold text-lit-bg hover:bg-lit-gold/40"; }
                    return (
                      <button key={rating} onClick={() => applySm2(cad.srsKey, rating as Rating)} className={ratingClass}>
                        {ratingLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
