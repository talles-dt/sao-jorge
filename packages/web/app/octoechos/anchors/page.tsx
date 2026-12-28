"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buildAnchorCatalog32, generateParallagiPhrase, NOTE_NAMES } from "@sao-jorge/shared";
import { ByzantineScoreView } from "@/components/octoechos/ByzantineScoreView";
import { IsonSynthEngine } from "@/components/octoechos/audio/isonSynth";
import { detectPitchYin } from "@/components/octoechos/audio/yinPitchDetector";

const LOCALSTORAGE_KEY = "sao_jorge_octoechos_n2_anchor";

type Rating = "again" | "hard" | "good" | "easy";

interface LocalCard {
  queue: string;
  ease: number;
  interval: number;
  reps: number;
  dueAt: string;
  lastRating: Rating;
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

const STYLES: Array<{ slug: string; label: string }> = [
  { slug: "apolytikion", label: "Apolytikion da Ressurreição" },
  { slug: "kekragarion", label: "Senhor, a Ti clamei (Kekragarion)" },
  { slug: "sticheron", label: "Estiquira da Ressurreição" },
  { slug: "prokeimenon", label: "Prokeimenon Dominical" },
];

const NOTE_NAMES_ARRAY: readonly string[] = ["Ni", "Pa", "Vou", "Ga", "Di", "Ke", "Zo", "Ni'"];

function moriaToHz(baseNiHz: number, moria: number): number {
  return baseNiHz * Math.pow(2, moria / 72);
}

export default function AnchorsPage() {
  const engineRef = useRef<IsonSynthEngine | null>(null);
  const [toneId, setToneId] = useState(1);
  const [baseNiHz, setBaseNiHz] = useState(261.63);
  const [scoreMode, setScoreMode] = useState<"neumes" | "parallagi" | "melos">("melos");
  const [selectedSlug, setSelectedSlug] = useState("apolytikion");
  const [srNotes, setSrNotes] = useState<number[]>([]);
  const [srCursor, setSrCursor] = useState(0);
  const [srMicActive, setSrMicActive] = useState(false);
  const [srDetected, setSrDetected] = useState<string | null>(null);
  const [localCards, setLocalCards] = useState<Record<string, LocalCard>>({});
  const rafRef = useRef<number | null>(null);

  const activeTone = TONES.find((t) => t.id === toneId) ?? TONES[0];
  const catalog = buildAnchorCatalog32();
  const pieces = catalog.filter((p) => p.toneId === toneId);
  const activePiece = pieces.find((p) => p.slug === selectedSlug) ?? pieces[0];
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
    setSelectedSlug(pieces[0]?.slug ?? "apolytikion");
  }, [toneId, pieces]);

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

  const playAnchor = useCallback(() => {
    engineRef.current?.stopIson();
    const steps = [
      { noteIdx: activeTone.baseIdx, syllable: activeTone.baseName, targetIson: activeTone.baseIdx },
      { noteIdx: (activeTone.baseIdx + 1) % 8, syllable: "do", targetIson: activeTone.baseIdx },
      { noteIdx: (activeTone.baseIdx + 2) % 8, syllable: "re", targetIson: activeTone.baseIdx },
    ];
    steps.forEach((step, idx) => {
      const t = setTimeout(() => {
        engineRef.current?.startOrUpdateIson(baseNiHz, step.targetIson);
        engineRef.current?.playVocalNote(moriaToHz(baseNiHz, scale[step.noteIdx]), 0.42, 0.24);
      }, idx * 390);
      rafRef.current = window.setTimeout(() => clearTimeout(t), steps.length * 390 + 1000);
    });
    const stopT = setTimeout(() => engineRef.current?.stopIson(), steps.length * 390 + 600);
    rafRef.current = window.setTimeout(() => clearTimeout(stopT), steps.length * 390 + 800);
  }, [activeTone, baseNiHz, scale]);

  const generateSr = useCallback(() => {
    const notes = generateParallagiPhrase(activeTone.baseIdx, 8);
    setSrNotes(notes);
    setSrCursor(0);
    setSrDetected(null);
  }, [activeTone.baseIdx]);

  const playSrRef = useCallback(() => {
    if (srNotes.length === 0) return;
    const first = srNotes[0];
    engineRef.current?.playVocalNote(moriaToHz(baseNiHz, scale[first]), 0.9, 0.26);
  }, [srNotes, baseNiHz, scale]);

  const advanceSr = useCallback(() => {
    if (srCursor >= srNotes.length - 1) {
      applySm2(`sr-tone-${toneId}`, "good");
      setSrDetected("Frase concluída!");
      return;
    }
    setSrCursor((c) => c + 1);
  }, [srCursor, srNotes.length, toneId, applySm2]);

  const simulateSr = useCallback(() => {
    if (srCursor >= srNotes.length) {
      generateSr();
      return;
    }
    const targetIdx = srNotes[srCursor];
    const hz = moriaToHz(baseNiHz, scale[targetIdx]);
    engineRef.current?.playVocalNote(hz, 0.35, 0.2);
    setSrDetected(`Simulado: ${hz.toFixed(1)} Hz (+0.0 moria)`);
    advanceSr();
  }, [srCursor, srNotes, baseNiHz, scale, advanceSr, generateSr]);

  const toggleSrMic = useCallback(async () => {
    if (srMicActive) {
      setSrMicActive(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setSrDetected("Microfone indisponível. Use Simular Acerto.");
      return;
    }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const source = ctx.createMediaStreamSource(stream);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 70;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1100;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      source.connect(hp);
      hp.connect(lp);
      lp.connect(analyser);

      setSrMicActive(true);
      const buf = new Float32Array(analyser.fftSize);
      let holdFrames = 0;
      const loop = () => {
        if (!srMicActive) return;
        analyser.getFloatTimeDomainData(buf);
        const f = detectPitchYin(buf, ctx.sampleRate).freq;
        if (f > 65 && f < 950 && srCursor < srNotes.length) {
          let folded = f;
          while (folded < baseNiHz * 0.94) folded *= 2;
          while (folded > baseNiHz * 2.08) folded /= 2;
          const moria = 72 * Math.log2(folded / baseNiHz);
          const targetIdx = srNotes[srCursor];
          const diff = moria - scale[targetIdx];
          setSrDetected(`Detectado: ${f.toFixed(1)} Hz (${diff >= 0 ? '+' : ''}${diff.toFixed(1)} moria)`);
          if (Math.abs(diff) <= 2.2) {
            holdFrames += 1;
            if (holdFrames >= 10) {
              holdFrames = 0;
              advanceSr();
            }
          } else {
            holdFrames = Math.max(0, holdFrames - 1);
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      setSrDetected("Permissão negada. Use Simular Acerto.");
    }
  }, [srMicActive, srCursor, srNotes, baseNiHz, scale, advanceSr]);

  const toneBtnClass = (active: boolean) =>
    `rounded-md border px-2 py-2 text-left transition ${active ? 'border-lit-gold bg-lit-red text-[#f0e6d2] shadow' : 'border-lit-muted/40 bg-lit-bg text-lit-text hover:border-lit-gold'}`;

  const scoreBtnClass = (active: boolean) =>
    `rounded-md border px-2.5 py-1.5 text-xs transition ${active ? 'bg-lit-red text-[#f0e6d2] font-semibold' : 'border border-lit-bg/25 bg-white/80 text-lit-bg'}`;

  const pieceBtnClass = (active: boolean) =>
    `rounded-md border p-3 text-left transition ${active ? 'border-lit-red bg-lit-red text-[#f0e6d2] shadow' : 'border-lit-gold/40 bg-white/80 text-lit-bg hover:border-lit-gold-dark'}`;

  const srCellClass = (done: boolean, cur: boolean) =>
    `flex min-w-[64px] flex-col items-center rounded-md border px-2 py-2 transition ${done ? 'border-emerald-500/60 bg-emerald-950/50 text-emerald-300' : cur ? 'border-lit-gold bg-lit-gold/20 text-lit-gold ring-2 ring-lit-gold/50' : 'border-lit-muted/40 bg-lit-bg text-lit-text'}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="sticky top-0 z-50 bg-[#8b1a1e] text-[#f0e6d2] shadow-lg mb-6">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-bold tracking-wide">
            <span className="text-xl">☩</span>
            <span>São Jorge</span>
            <span className="ml-2 hidden rounded bg-[#5c1013]/80 px-2 py-0.5 font-ui text-xs font-medium text-[#f0e6d2]/90 sm:inline">
              Octoechos · Etapa 2 — 32 Peças Âncora
            </span>
          </div>
        </div>
      </nav>

      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-lit-gold sm:text-2xl">32 Peças Âncora & Leitura YIN</h1>
          <p className="font-ui text-xs text-lit-text-secondary">4 peças padrão por tom · Neumes / Parallagi / Português · Leitura à primeira vista com YIN.</p>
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
              <button
                key={t.id}
                onClick={() => setToneId(t.id)}
                className={toneBtnClass(active)}
              >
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
            <h2 className="font-display text-xl font-bold text-lit-bg">Pacote Âncora do {activeTone.short} ({pieces.length} de 32 Peças)</h2>
            <p className="rubric mt-1">Estrutura pronta para receber arquivos .byz.html (Neanes) e áudio de referência no R2.</p>
          </div>
          <div className="flex gap-1.5 font-ui">
            {(["neumes", "parallagi", "melos"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setScoreMode(m)}
                className={scoreBtnClass(scoreMode === m)}
              >
                {m === "neumes" ? "Só Neumas" : m === "parallagi" ? "Parallagi" : "Português"}
              </button>
            ))}
          </div>
        </div>

        <div id="anchor-pieces-grid" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 font-ui">
          {pieces.map((p) => {
            const active = p.slug === selectedSlug;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedSlug(p.slug)}
                className={pieceBtnClass(active)}
              >
                <div className={`text-[10px] font-semibold uppercase ${active ? 'text-lit-gold' : 'text-lit-rubric'}`}>{p.style}</div>
                <div className="mt-1 font-display text-sm font-bold">{p.title}</div>
                <div className={`mt-1.5 text-[11px] ${active ? 'text-[#f0e6d2]/80' : 'text-lit-bg/70'}`}>{activePiece.byzHtmlPath}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-md border border-lit-gold/40 bg-white/85 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="rubric text-xs">{activeTone.name} · {activePiece.style} · R2: {activePiece.r2AudioKey}</div>
              <div className="font-display text-base font-bold text-lit-bg">{activePiece.title}</div>
            </div>
            <button
              onClick={playAnchor}
              className="rounded-md bg-lit-gold px-3.5 py-1.5 font-ui text-xs font-semibold text-lit-bg hover:brightness-105"
            >
              Ouvir Frase (72 Moria)
            </button>
          </div>
          <div id="anchor-score-strip" className="flex flex-wrap items-end gap-2">
            <ByzantineScoreView
              title={activePiece.title}
              subtitle={activePiece.style}
              steps={[
                { noteIdx: activeTone.baseIdx, syllable: activeTone.baseName, targetIson: activeTone.baseIdx },
                { noteIdx: (activeTone.baseIdx + 1) % 8, syllable: "do", targetIson: activeTone.baseIdx },
                { noteIdx: (activeTone.baseIdx + 2) % 8, syllable: "re", targetIson: activeTone.baseIdx },
                { noteIdx: (activeTone.baseIdx + 3) % 8, syllable: "mi", targetIson: activeTone.baseIdx },
              ]}
              activeIndex={-1}
              byzHtmlContent={null}
              onPlay={playAnchor}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 card-dark-panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-lit-gold">Leitura à Primeira Vista em Parallagi (com YIN)</h3>
            <p className="font-ui text-xs text-lit-text-secondary">Cante cada nota destacada no microfone (ou clique em "Simular Acerto") para avançar o cursor na escala do tom ativo.</p>
          </div>
          <div className="flex flex-wrap gap-2 font-ui">
            <button onClick={generateSr} className="rounded-md border border-lit-gold/50 bg-lit-bg px-3 py-1.5 text-xs font-semibold text-lit-gold hover:bg-lit-gold/15">
              Nova Frase (8 Neumas)
            </button>
            <button onClick={playSrRef} className="rounded-md bg-lit-gold px-3 py-1.5 text-xs font-semibold text-lit-bg">
              Ouvir Nota Inicial
            </button>
            <button
              onClick={toggleSrMic}
              className="rounded-md bg-lit-red text-[#f0e6d2] px-3 py-1.5 text-xs font-semibold"
            >
              {srMicActive ? "Parar Microfone YIN" : "Ativar Microfone YIN"}
            </button>
            <button onClick={simulateSr} className="rounded-md border border-lit-muted/60 bg-lit-bg px-3 py-1.5 text-xs text-lit-text">
              Simular Acerto
            </button>
          </div>
        </div>

        <div id="sr-strip" className="mt-4 flex flex-wrap gap-2">
          {srNotes.map((nIdx, i) => {
            const done = i < srCursor;
            const cur = i === srCursor;
            return (
              <div
                key={`sr-${i}`}
                className={srCellClass(done, cur)}
              >
                <div className="text-lit-bg">{NOTE_NAMES_ARRAY[nIdx]}</div>
                <div className="font-display text-xs font-bold">{moriaToHz(baseNiHz, scale[nIdx]).toFixed(0)} Hz</div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-lit-muted/30 bg-lit-bg px-3.5 py-2.5 font-ui text-xs">
          <span id="sr-status" className="text-lit-text">
            {srCursor >= srNotes.length ? "Frase concluída!" : `Alvo atual: ${NOTE_NAMES_ARRAY[srNotes[srCursor] ?? 0]}`}
          </span>
          <span id="sr-detected" className="font-mono text-lit-gold">
            {srDetected ? `Detectado: ${srDetected}` : "Gere ou cante a primeira nota destacada."}
          </span>
        </div>
      </div>

      <div className="mt-6 card-liturgical p-6">
        <h3 className="font-display text-lg text-lit-gold mb-3">Sobre as 32 Peças</h3>
        <p className="text-lit-text-secondary mb-4">
          O catálogo declara 32 peças âncora (4 estilos × 8 tons) com chaves R2 de áudio de referência
          {'octoechos/ref/tone-{1..8}/{slug}.opus'} e caminhos para exportações `.byz.html` da fonte
          <span className="font-ui text-lit-muted">Neanes</span> (SBMuFL). Enquanto os arquivos `.byz.html`
          não forem adicionados para os demais tons, o componente <em className="font-display italic">ByzantineScoreView</em>
          renderiza o modo declarativo tocável em 72 moria sem quebrar a experiência.
        </p>
      </div>
    </div>
  );
}
