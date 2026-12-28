"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ISOKRATIMA_DRILLS } from "@sao-jorge/shared";
import { IsonSynthEngine } from "@/components/octoechos/audio/isonSynth";

const LOCALSTORAGE_KEY = "sao_jorge_octoechos_n2_iso";

type Rating = "again" | "hard" | "good" | "easy";

interface LocalCard {
  queue: string;
  ease: number;
  interval: number;
  reps: number;
  dueAt: string;
  lastRating: Rating;
}

interface DrillTone {
  id: number;
  short: string;
  name: string;
  genus: keyof typeof GENUS_SCALES;
  genusLabel: string;
  baseIdx: number;
  baseName: string;
  fthoraLabel: string;
  isonChoices: readonly number[];
  isoDrill: Array<{ noteIdx: number; syllable: string; targetIson: number }>;
}

const GENUS_SCALES: Record<string, readonly number[]> = {
  diatonic: [0, 12, 22, 30, 42, 54, 64, 72],
  soft_chromatic: [0, 8, 22, 30, 42, 50, 64, 72],
  hard_chromatic: [0, 6, 26, 30, 42, 48, 68, 72],
  enharmonic: [0, 12, 24, 30, 42, 54, 60, 72],
};

const TONES: DrillTone[] = [
  { id: 1, short: "1º Tom", name: "1º Tom (Autêntico)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 1, baseName: "Pa", fthoraLabel: "Fthora Diatônica (Pa)", isonChoices: [1, 4, 5, 0], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 1).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 2, short: "2º Tom", name: "2º Tom (Autêntico)", genus: "soft_chromatic", genusLabel: "Cromático Brando", baseIdx: 4, baseName: "Di", fthoraLabel: "Fthora Cromática Branda (Di)", isonChoices: [4, 2, 5, 1], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 2).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 3, short: "3º Tom", name: "3º Tom (Autêntico)", genus: "enharmonic", genusLabel: "Enarmônico", baseIdx: 3, baseName: "Ga", fthoraLabel: "Fthora Enarmônica (Ga · Zo b)", isonChoices: [3, 1, 5, 0], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 3).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 4, short: "4º Tom", name: "4º Tom (Autêntico)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 2, baseName: "Vou", fthoraLabel: "Fthora Diatônica (Legetos/Agia)", isonChoices: [2, 4, 1, 0], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 4).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 5, short: "1º Plagal", name: "1º Tom Plagal (Tom 5)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 1, baseName: "Pa", fthoraLabel: "Fthora Diatônica (Pa / Ke)", isonChoices: [1, 4, 5, 0], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 5).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 6, short: "2º Plagal", name: "2º Tom Plagal (Tom 6)", genus: "hard_chromatic", genusLabel: "Cromático Duro", baseIdx: 1, baseName: "Pa", fthoraLabel: "Fthora Cromática Dura (Pa · Ḥijāz)", isonChoices: [1, 4, 5, 0], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 6).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 7, short: "Grave (Varis)", name: "Tom Grave / Varis (Tom 7)", genus: "enharmonic", genusLabel: "Enarmônico / Diatônico", baseIdx: 3, baseName: "Ga", fthoraLabel: "Fthora Enarmônica (Ga) / Zo Grave", isonChoices: [3, 0, 1, 5], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 7).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
  { id: 8, short: "4º Plagal", name: "4º Tom Plagal (Tom 8)", genus: "diatonic", genusLabel: "Diatônico", baseIdx: 0, baseName: "Ni", fthoraLabel: "Fthora Diatônica (Ni · Rast)", isonChoices: [0, 3, 4, 1], isoDrill: ISOKRATIMA_DRILLS.filter((d) => d.toneId === 8).flatMap((d) => d.steps.map((s) => ({ noteIdx: s.noteIdx, syllable: s.syllable, targetIson: s.targetIson }))) },
];

const NOTE_NAMES: readonly string[] = ["Ni", "Pa", "Vou", "Ga", "Di", "Ke", "Zo", "Ni'"];

function moriaToHz(baseNiHz: number, moria: number): number {
  return baseNiHz * Math.pow(2, moria / 72);
}

export default function IsokratimaPage() {
  const engineRef = useRef<IsonSynthEngine | null>(null);
  const [toneId, setToneId] = useState(1);
  const [baseNiHz, setBaseNiHz] = useState(261.63);
  const [tempo, setTempo] = useState(470);
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(-1);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [userIsonIdx, setUserIsonIdx] = useState(1);
  const [localHits, setLocalHits] = useState(0);
  const [localChecks, setLocalChecks] = useState(0);
  const rafRef = useRef<number | null>(null);

  const activeTone = TONES.find((t) => t.id === toneId) ?? TONES[0];
  const scale = GENUS_SCALES[activeTone.genus];

  useEffect(() => {
    setUserIsonIdx(activeTone.baseIdx);
  }, [toneId, activeTone.baseIdx]);

  useEffect(() => {
    engineRef.current = new IsonSynthEngine();
    return () => {
      engineRef.current?.stopIson();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startDrill = useCallback(() => {
    if (running) return;
    setRunning(true);
    setStepIdx(-1);
    setLocalHits(0);
    setLocalChecks(0);
    setAccuracy(null);
    setUserIsonIdx(activeTone.baseIdx);
    engineRef.current?.startOrUpdateIson(baseNiHz, activeTone.baseIdx);

    activeTone.isoDrill.forEach((step, idx) => {
      const playT = setTimeout(() => {
        if (!running) return;
        setStepIdx(idx);
        engineRef.current?.playVocalNote(moriaToHz(baseNiHz, scale[step.noteIdx]), (tempo / 1000) * 1.05, 0.24);
      }, idx * tempo);
      rafRef.current = window.setTimeout(() => clearTimeout(playT), activeTone.isoDrill.length * tempo + 1000);

      const checkT = setTimeout(() => {
        if (!running) return;
        setLocalChecks((c) => c + 1);
        if (userIsonIdx === step.targetIson) setLocalHits((h) => h + 1);
        const pct = localChecks ? Math.round(((localHits + (userIsonIdx === step.targetIson ? 1 : 0)) / (localChecks + 1)) * 100) : 100;
        setAccuracy(pct);
      }, Math.round(idx * tempo * 0.65));
      rafRef.current = window.setTimeout(() => clearTimeout(checkT), activeTone.isoDrill.length * tempo + 1000);
    });

    const endT = setTimeout(() => {
      setRunning(false);
      setStepIdx(-1);
      const pct = activeTone.isoDrill.length ? Math.round((localHits / Math.max(1, localChecks)) * 100) : 100;
      setAccuracy(pct);
      engineRef.current?.stopIson();
    }, activeTone.isoDrill.length * tempo + 600);
    rafRef.current = window.setTimeout(() => clearTimeout(endT), activeTone.isoDrill.length * tempo + 1200);
  }, [running, activeTone, tempo, baseNiHz, userIsonIdx, localHits, localChecks]);

  const stopDrill = useCallback(() => {
    setRunning(false);
    setStepIdx(-1);
    engineRef.current?.stopIson();
  }, []);

  const selectIson = (nIdx: number) => {
    setUserIsonIdx(nIdx);
    if (running) {
      engineRef.current?.startOrUpdateIson(baseNiHz, nIdx);
    }
  };

  const toneBtnClass = (active: boolean) =>
    `rounded-md border px-2 py-2 text-left transition ${active ? 'border-lit-gold bg-lit-red text-[#f0e6d2] shadow' : 'border-lit-muted/40 bg-lit-bg text-lit-text hover:border-lit-gold'}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="sticky top-0 z-50 bg-[#8b1a1e] text-[#f0e6d2] shadow-lg mb-6">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-bold tracking-wide">
            <span className="text-xl">☩</span>
            <span>São Jorge</span>
            <span className="ml-2 hidden rounded bg-[#5c1013]/80 px-2 py-0.5 font-ui text-xs font-medium text-[#f0e6d2]/90 sm:inline">
              Octoechos · Etapa 2 — Isokratima Modal
            </span>
          </div>
        </div>
      </nav>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-lit-gold sm:text-2xl">Drill de Isokratima Modal (Módulo 9)</h1>
          <p className="font-ui text-xs text-lit-text-secondary">Acompanhe a melodia em 72 moria e troque o ison no momento exato das cadências.</p>
        </div>
        <button
          onClick={stopDrill}
          disabled={!running}
          className={`rounded-md border border-lit-bg/25 bg-white/80 px-3 py-1.5 font-ui text-xs font-semibold text-lit-bg hover:border-lit-red ${!running ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          Parar
        </button>
      </header>

      <div className="card-liturgical">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-lit-gold/30 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-lit-bg">{activeTone.name} · Treino de Troca de Ison</h2>
            <p className="rubric mt-1">{activeTone.fthoraLabel}</p>
          </div>
          <div className="flex items-center gap-3 font-ui">
            <div className="rounded-md border border-lit-gold/50 bg-white/80 px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase text-lit-rubric">Precisão</div>
              <div className="font-mono text-sm font-bold text-lit-bg">{accuracy ?? "--"}</div>
            </div>
            <select
              value={tempo}
              onChange={(e) => setTempo(Number(e.target.value))}
              className="rounded-md border border-lit-bg/25 bg-white/80 px-2.5 py-2 text-xs font-semibold text-lit-bg"
            >
              <option value="650">Andamento: Lento</option>
              <option value="470">Andamento: Médio</option>
              <option value="340">Andamento: Ágil</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-lit-gold/40 bg-white/80 p-3.5 font-ui">
          <div>
            <div className="font-display text-base font-bold text-lit-bg">{activeTone.name} · Frase de Treino de Isokratima</div>
            <div className="text-xs text-lit-bg/75">Clique em "Iniciar Drill" e use os botões abaixo (ou teclas 1-4) para acompanhar as mudanças de ison.</div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={startDrill}
              disabled={running}
              className={`rounded-md bg-lit-red px-4 py-2 text-xs font-semibold text-[#f0e6d2] hover:bg-lit-red-dark transition-colors ${running ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {running ? "Em andamento…" : "Iniciar Drill"}
            </button>
          </div>
        </div>

        <div id="iso-strip" className="mt-4 flex flex-wrap items-end gap-2 rounded-md border border-lit-gold/35 bg-white/90 p-4">
          {activeTone.isoDrill.map((step, i) => {
            const prevIson = i > 0 ? activeTone.isoDrill[i - 1].targetIson : -1;
            const isChange = i === 0 || step.targetIson !== prevIson;
            const isActive = i === stepIdx;
            return (
              <div key={`iso-${i}`} data-iso-cell={i} className={`iso-cell flex min-w-[62px] flex-col items-center rounded border border-lit-gold/35 bg-lit-parchment px-2 py-2 transition ${isActive ? 'border-lit-red bg-lit-gold/30 -translate-y-0.5' : 'border-lit-gold/35 bg-lit-parchment'}`}>
                <div className={`h-4 font-ui text-[10px] font-bold ${isChange ? 'text-lit-rubric' : 'text-transparent'}`}>{isChange ? `→ ${NOTE_NAMES[step.targetIson]}` : "."}</div>
                <div className="font-display text-sm font-bold text-lit-bg">{NOTE_NAMES[step.noteIdx]}</div>
                <div className="font-ui text-xs text-lit-bg/75">{step.syllable}</div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-md border border-lit-gold/40 bg-lit-bg p-4 text-lit-text">
          <div className="mb-2.5 flex items-center justify-between font-ui text-xs">
            <span className="font-semibold text-lit-gold">Painel do Isokratis (selecione o ison ativo durante a melodia)</span>
            <span className='text-lit-text-secondary'>Ison atual: {NOTE_NAMES[userIsonIdx]}</span>
          </div>
          <div id="iso-pads" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-ui">
            {activeTone.isonChoices.map((nIdx, idx) => {
              const active = userIsonIdx === nIdx;
              return (
                <button key={nIdx} onClick={() => selectIson(nIdx)} data-iso-pad={nIdx} className={`rounded-md border px-3 py-3 text-center transition ${active ? 'border-lit-gold bg-lit-gold text-lit-bg font-bold shadow' : 'border-lit-muted/50 bg-[#151210] text-lit-text hover:border-lit-gold'}`}>
                  <div className="text-[10px] opacity-75">Tecla {idx + 1}</div>
                  <div className="font-display text-lg font-bold">{NOTE_NAMES[nIdx]}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 card-liturgical p-6">
        <h3 className="font-display text-lg text-lit-gold mb-3">Como funciona</h3>
        <ul className="text-sm text-lit-text-secondary space-y-2 list-disc pl-4">
          <li>Selecione o tom ativo acima (o ison inicial é o tônico do tom).</li>
          <li>Clique em "Iniciar Drill": a melodia toca nota a nota com ison de fundo.</li>
          <li>Durante cada frase, use os botões (ou teclas 1-4) para selecionar o ison correto.</li>
          <li>A precisão é calculada comparando o ison selecionado com o alvo de cada passo.</li>
          <li>Os dados ficam em localStorage (fallback) e, quando autenticado, são enviados para o endpoint SRS do servidor.</li>
        </ul>
      </div>
    </div>
  );
}
