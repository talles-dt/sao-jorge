"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { IsonSynthEngine } from "@/components/octoechos/audio/isonSynth";
import { detectPitchYin, createVocalMicAnalyser } from "@/components/octoechos/audio/yinPitchDetector";
import Link from "next/link";

const NOTE_NAMES: readonly string[] = ["Ni", "Pa", "Vou", "Ga", "Di", "Ke", "Zo", "Ni'"];

const GENUS_MORIA: Record<string, readonly number[]> = {
  diatonic: [0, 12, 22, 30, 42, 54, 64, 72],
  soft_chromatic: [0, 8, 22, 30, 42, 50, 64, 72],
  hard_chromatic: [0, 6, 26, 30, 42, 48, 68, 72],
  enharmonic: [0, 12, 24, 30, 42, 54, 60, 72],
};

const TET_MORIA: readonly number[] = [0, 12, 24, 30, 42, 54, 66, 72];

function moriaToFrequency(baseNiHz: number, moria: number): number {
  return baseNiHz * Math.pow(2, moria / 72);
}

const NOTE_FREQS_HZ: Record<string, number> = {
  Ni: 261.63, Pa: 293.66, Vou: 329.63, Ga: 349.23, Di: 392.00, Ke: 440.00, Zo: 493.88, "Ni'": 523.25,
};

type Genus = "diatonic" | "soft_chromatic" | "hard_chromatic" | "enharmonic";

export default function LabPage() {
  const engineRef = useRef<IsonSynthEngine | null>(null);
  const [isonActive, setIsonActive] = useState(false);
  const [baseNiHz, setBaseNiHz] = useState(261.63);
  const [genus, setGenus] = useState<Genus>("diatonic");
  const [use12Tet, setUse12Tet] = useState(false);
  const [zoFlat, setZoFlat] = useState(false);
  const [detected, setDetected] = useState<{ freq: number; note: string; moria: number; clarity: number; rms: number } | null>(null);
  const [micActive, setMicActive] = useState(false);
  const rafRef = useRef<number | null>(null);

  const scale = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return [];
    return eng.getScaleMoria(genus, use12Tet, zoFlat);
  }, [genus, use12Tet, zoFlat]);

  useEffect(() => {
    engineRef.current = new IsonSynthEngine();
    return () => {
      engineRef.current?.stopIson();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isonActive) {
      engineRef.current?.stopIson();
      return;
    }
    const eng = engineRef.current!;
    eng.startOrUpdateIson(baseNiHz, 0);
    return () => eng.stopIson();
  }, [isonActive, baseNiHz]);

  useEffect(() => {
    if (!micActive) return;
    (async () => {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const { stream, analyser } = await createVocalMicAnalyser(ctx);
      const buf = new Float32Array(analyser.fftSize);
      const loop = () => {
        if (!micActive) return;
        analyser.getFloatTimeDomainData(buf);
        const est = detectPitchYin(buf, ctx.sampleRate);
        if (est.freq > 0 && est.clarity > 0.5) {
          const moria = 72 * Math.log2(est.freq / baseNiHz);
          let nearest = NOTE_NAMES[0];
          let nearestDist = Infinity;
          for (const name of NOTE_NAMES) {
            const f = NOTE_FREQS_HZ[name] ?? est.freq;
            const d = Math.abs(Math.log2(est.freq / f));
            if (d < nearestDist) { nearestDist = d; nearest = name; }
          }
          setDetected({ freq: est.freq, note: nearest, moria: Number(moria.toFixed(1)), clarity: est.clarity, rms: est.rms });
        } else {
          setDetected(null);
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
      return () => {
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
      };
    })();
    return () => { setMicActive(false); };
  }, [micActive, baseNiHz]);

  const moriaNotes = scale();
  const toneNames = NOTE_NAMES;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-display text-lit-gold">Laboratório dos 72 Moria</h1>
        <p className="mt-2 text-lit-text-secondary">Microtonalidade bizantina — escala de 72 moria (Comissão Patriarcal de 1881)</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <section className="card-liturgical p-6">
            <h2 className="font-display text-xl text-lit-gold mb-4">Ison (drone modal)</h2>
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <button
                onClick={() => setIsonActive(!isonActive)}
                className={`px-4 py-2 rounded text-sm font-ui ${isonActive ? "bg-lit-red text-white" : "bg-lit-parchment text-lit-bg"}`}
              >
                {isonActive ? "⬤ Desligar ison" : "○ Ligar ison"}
              </button>
              <label className="text-sm text-lit-text-secondary">Ni base (Hz)</label>
              <input
                type="number"
                value={baseNiHz}
                onChange={(e) => setBaseNiHz(parseFloat(e.target.value) || 261.63)}
                className="w-24 bg-lit-bg border border-lit-muted text-lit-text rounded px-2 py-1"
              />
            </div>
          </section>

          <section className="card-liturgical p-6">
            <h2 className="font-display text-xl text-lit-gold mb-4">Escala por gênero</h2>
            <div className="flex gap-2 mb-4">
              {["diatonic", "soft_chromatic", "hard_chromatic", "enharmonic"].map((g) => (
                <button
                  key={g}
                  onClick={() => setGenus(g as Genus)}
                  className={`px-3 py-1 rounded text-xs font-ui ${genus === g ? "bg-lit-gold text-lit-bg" : "bg-lit-parchment text-lit-bg border border-lit-muted"}`}
                >
                  {g}
                </button>
              ))}
              <label className="ml-2 flex items-center gap-1 text-xs text-lit-text-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={use12Tet}
                  onChange={() => setUse12Tet(!use12Tet)}
                  className="bg-lit-bg border-lit-muted"
                />
                12-TET
              </label>
              <label className="ml-2 flex items-center gap-1 text-xs text-lit-text-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={zoFlat}
                  onChange={() => setZoFlat(!zoFlat)}
                  className="bg-lit-bg border-lit-muted"
                />
                Zo ♭ (atração diatônica)
              </label>
            </div>
            <div className="grid grid-cols-8 gap-2">
              {moriaNotes.map((m, i) => {
                const freq = moriaToFrequency(baseNiHz, m);
                return (
                  <button
                    key={i}
                    onClick={() => engineRef.current?.playVocalNote(freq, 0.6)}
                    className="aspect-square rounded bg-lit-bg border border-lit-muted text-lit-text text-xs font-ui hover:bg-lit-parchment hover:text-lit-bg transition-colors"
                    title={`${toneNames[i] ?? i} — ${Math.round(moriaToFrequency(baseNiHz, m))} Hz`}
                  >
                    {toneNames[i] ?? i}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-lit-muted text-center">
              Frequências calculadas em 72 moria: f = f₀ × 2^(m/72)
            </p>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card-liturgical p-6">
            <h2 className="font-display text-xl text-lit-gold mb-4">Afinador (microfone)</h2>
            <div className="flex gap-3 items-center mb-4">
              <button
                onClick={() => setMicActive(!micActive)}
                className={`px-4 py-2 rounded text-sm font-ui ${micActive ? "bg-lit-red text-white" : "bg-lit-parchment text-lit-bg"}`}
              >
                {micActive ? "⬤ Ouvindo" : "○ Ouvir microfone"}
              </button>
              <span className={`text-xs font-ui ${micActive ? "text-lit-red animate-pulse" : "text-lit-muted"}`}>
                {micActive ? "Capturando…" : "Permita o microfone para afinar"}
              </span>
            </div>
            {detected ? (
              <div className="space-y-2">
                <div className="text-4xl font-display text-lit-gold">{detected.note}</div>
                <div className="text-lit-text-secondary text-sm">{detected.freq.toFixed(1)} Hz · {detected.moria} moria · clareza {(detected.clarity * 100).toFixed(0)}%</div>
                <div className="w-full bg-lit-bg rounded h-2 border border-lit-muted overflow-hidden">
                  <div
                    className="h-full bg-lit-gold"
                    style={{ width: Math.min(100, Math.max(0, detected.clarity * 100)) + "%" }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-center text-lit-muted text-sm">Aguardando som…</p>
            )}
          </section>

          <section className="card-liturgical p-6">
            <h2 className="font-display text-sm text-lit-gold mb-3">Como usar</h2>
            <ul className="text-sm text-lit-text-secondary space-y-2 list-disc pl-4">
              <li>Ligue o ison para ouvir a tônica modal (Ni por padrão).</li>
              <li>Toque as notas da escala para comparar 72 moria vs 12-TET.</li>
              <li>Ative o microfone e cante uma nota sustentada para ver a afinação em moria.</li>
              <li>Desligue eco/cancelamento de ruído no navegador se o afinador travar.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
