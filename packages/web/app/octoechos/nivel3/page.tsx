"use client";

import { useState } from "react";
import Link from "next/link";
import {
  applyMoriaAttractions,
  AUTOMELA_CATALOG,
  analyzePortugueseProsody,
  buildTypikonServiceSheet,
  TYPIKON_QUIZ_QUESTIONS,
  CERTIFICATION_MILESTONES,
  type OctoechosLevel,
  type Genus,
} from "@sao-jorge/shared";
import { CertificationRecorder } from "@/components/octoechos/CertificationRecorder";

const NOTE_NAMES = ["Ni", "Pa", "Vou", "Ga", "Di", "Ke", "Zo", "Ni'"] as const;
const BASE_NI_HZ = 261.63;

const GENUS_SCALES: Record<Genus, readonly number[]> = {
  diatonic: [0, 12, 22, 30, 42, 54, 64, 72],
  soft_chromatic: [0, 8, 22, 30, 42, 50, 64, 72],
  hard_chromatic: [0, 6, 26, 30, 42, 48, 68, 72],
  enharmonic: [0, 12, 24, 30, 42, 54, 60, 72],
};

function moriaToHz(moria: number) {
  return BASE_NI_HZ * Math.pow(2, moria / 72);
}

export default function Nivel3Page() {
  const [activeTab, setActiveTab] = useState<
    "modulacoes" | "prosodia" | "typikon" | "certificacao"
  >("modulacoes");

  // ── Estado: Modulações (Módulo 10) ──
  const [attrOffsets, setAttrOffsets] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);

  // ── Estado: Prosódia (Módulo 11) ──
  const [automelonKey, setAutomelonKey] = useState<string>("efrata");
  const [prosodyText, setProsodyText] = useState<string>(
    "Ó grande mártir Jorge, campeão da fé ortodoxa, intercede sem cessar por nossas almas.",
  );
  const [prosodyTokens, setProsodyTokens] = useState<{ word: string; stressed: boolean }[]>([]);

  // ── Estado: Typikon (Módulo 12) ──
  const [typikonTone, setTypikonTone] = useState<string>("1");
  const [typikonScenario, setTypikonScenario] = useState<
    "ordinary" | "saint" | "lent" | "pascha"
  >("ordinary");
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizTotal, setQuizTotal] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<string>("");

  const automelon = AUTOMELA_CATALOG.find((a) => a.key === automelonKey)!;
  const toneRows = buildTypikonServiceSheet(Number(typikonTone), typikonScenario);
  const quizItem = TYPIKON_QUIZ_QUESTIONS[quizIdx % TYPIKON_QUIZ_QUESTIONS.length];

  const bookColors: Record<string, string> = {
    Horologion: "bg-stone-800 text-stone-100",
    Octoechos: "bg-lit-gold text-lit-bg",
    Menaion: "bg-lit-red text-[#f0e6d2]",
    Triodion: "bg-purple-900 text-purple-100",
    Pentecostarion: "bg-emerald-800 text-emerald-100",
  };

  function analyzeProsody() {
    const words = prosodyText.trim().split(/\s+/).filter(Boolean);
    setProsodyTokens(
      words.map((w) => ({
        word: w,
        stressed:
          /[áéíóúâêôãõ]/i.test(w) ||
          /[,.;:!?]$/.test(w) ||
          (w.length >= 5 && words.indexOf(w) % 2 === 1),
      })),
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#1a1714] text-lit-text antialiased">
      {/* Top Nav */}
      <nav className="sticky top-0 z-50 bg-lit-red text-[#f0e6d2] shadow-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 font-display text-lg font-bold tracking-wide">
            <span className="text-xl">☩</span>
            <span>São Jorge</span>
            <span className="ml-2 hidden rounded bg-lit-red-dark/80 px-2 py-0.5 font-ui text-xs font-medium text-[#f0e6d2]/90 sm:inline">
              Octoechos · Etapa 3 (Nível 3 &amp; Certificação)
            </span>
          </div>
          <div className="flex items-center gap-2 font-ui text-xs">
            <span className="rounded bg-lit-gold px-2 py-0.5 font-semibold text-lit-bg text-xs">
              Nível Atual: Cantor Autônomo
            </span>
          </div>
        </div>
      </nav>

      {/* Subheader + Tabs */}
      <div className="border-b border-lit-gold/20 bg-[#151210]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="font-display text-xl font-bold text-lit-gold sm:text-2xl">
              Formação de Cantor Autônomo (Módulos 10 a 12)
            </h1>
            <p className="font-ui text-xs text-lit-text-secondary">
              Atrações &amp; Modulações · Prosódia em Português · Simulador de Typikon · Certificação R2 / Admin
            </p>
          </div>
          <div className="flex gap-1.5 overflow-x-auto font-ui" role="tablist">
            <button
              onClick={() => setActiveTab("modulacoes")}
              className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold sm:text-sm transition ${
                activeTab === "modulacoes"
                  ? "bg-lit-gold text-lit-bg"
                  : "text-lit-text hover:bg-lit-gold/15"
              }`}
            >
              Modulações & Papádico
            </button>
            <button
              onClick={() => setActiveTab("prosodia")}
              className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold sm:text-sm transition ${
                activeTab === "prosodia"
                  ? "bg-lit-gold text-lit-bg"
                  : "text-lit-text hover:bg-lit-gold/15"
              }`}
            >
              Prosódia & Prosomia
            </button>
            <button
              onClick={() => setActiveTab("typikon")}
              className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold sm:text-sm transition ${
                activeTab === "typikon"
                  ? "bg-lit-gold text-lit-bg"
                  : "text-lit-text hover:bg-lit-gold/15"
              }`}
            >
              Simulador de Typikon
            </button>
            <button
              onClick={() => setActiveTab("certificacao")}
              className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold sm:text-sm transition ${
                activeTab === "certificacao"
                  ? "bg-lit-gold text-lit-bg"
                  : "text-lit-text hover:bg-lit-gold/15"
              }`}
            >
              Certificação & Admin
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {/* TAB 1: MODULAÇÕES & PAPÁDICO */}
        {activeTab === "modulacoes" && (
          <section className="tab-panel space-y-6">
            <div className="card-liturgical">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-lit-gold/30 pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-lit-bg">
                    Modulação Interna por Fthora (Módulo 10)
                  </h2>
                  <p className="rubric">
                    A frase inicia no 1º Tom (Diatônico em Pa), modula para Cromático Duro (2º Plagal /
                    Ḥijāz) e retorna ao Diatônico sem perder a tônica.
                  </p>
                </div>
                <div className="flex gap-2 font-ui">
                  <button
                    onClick={() => {
                      // Audio handled via Web Audio in prototype; here we render the phrase visually
                    }}
                    className="rounded-md bg-lit-red px-4 py-2 text-xs font-semibold text-[#f0e6d2] hover:bg-lit-red-dark"
                  >
                    Ouvir Modulação com Ison
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-2 rounded-md border border-lit-gold/40 bg-white/90 p-4">
                {[
                  { noteIdx: 1, genus: "diatonic" as Genus, isonIdx: 1, label: "Pa", tag: "Diatônico" },
                  { noteIdx: 2, genus: "diatonic", isonIdx: 1, label: "Vou", tag: "" },
                  { noteIdx: 3, genus: "diatonic", isonIdx: 1, label: "Ga", tag: "" },
                  { noteIdx: 4, genus: "diatonic", isonIdx: 4, label: "Di", tag: "Fthora Ḥijāz →" },
                  { noteIdx: 3, genus: "hard_chromatic", isonIdx: 1, label: "Ga", tag: "Crom. Duro" },
                  { noteIdx: 2, genus: "hard_chromatic", isonIdx: 1, label: "Vou", tag: "(+20m)" },
                  { noteIdx: 1, genus: "hard_chromatic", isonIdx: 1, label: "Pa", tag: "← Fthora Diat." },
                  { noteIdx: 2, genus: "diatonic", isonIdx: 1, label: "Vou", tag: "Retorno" },
                  { noteIdx: 1, genus: "diatonic", isonIdx: 1, label: "Pa", tag: "Final" },
                ].map((cell, idx) => (
                  <div
                    key={idx}
                    className={`flex min-w-[74px] flex-col items-center rounded border px-2.5 py-2 transition ${
                      cell.genus === "hard_chromatic"
                        ? "border-lit-red/60 bg-rose-50"
                        : "border-lit-gold/40 bg-lit-parchment"
                    }`}
                  >
                    {cell.tag && (
                      <div className="h-4 font-ui text-[10px] font-bold text-lit-rubric">{cell.tag}</div>
                    )}
                    <div className="my-1 font-display text-sm font-bold text-lit-bg">{cell.label}</div>
                    <div className="font-ui text-[10px] text-lit-bg/70">Ison: {NOTE_NAMES[cell.isonIdx]}</div>
                  </div>
                ))}
              </div>

              {/* Three Singing Styles Comparison */}
              <div className="mt-5 border-t border-lit-gold/30 pt-4">
                <h3 className="font-display text-base font-bold text-lit-bg mb-3">
                  Comparador dos Três Gêneros de Canto
                </h3>
                <p className="rubric text-xs mb-3">
                  Ouça o mesmo motivo em Pa no andamento e ornamentação de cada gênero tradicional.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3 font-ui">
                  {[
                    { key: "heirmologic", label: "1. Irmológico", badge: "Ágil · Silábico", color: "bg-lit-gold text-lit-bg" },
                    { key: "sticheraric", label: "2. Estiquirárico", badge: "Médio · Expressivo", color: "bg-lit-gold text-lit-bg" },
                    { key: "papadic", label: "3. Papádico", badge: "Lento · Melismático", color: "bg-lit-red text-[#f0e6d2]" },
                  ].map((g) => (
                    <div key={g.key} className="rounded-md border border-lit-gold/40 bg-white/80 p-3.5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-display text-sm font-bold text-lit-bg">{g.label}</span>
                        <span className={`tone-badge ${g.color}`}>{g.badge}</span>
                      </div>
                      <p className="text-xs text-lit-bg/80 mb-3">
                        {g.key === "heirmologic"
                          ? "1 a 2 notas por sílaba (Apolytikia, Irmoi, Katavasias)."
                          : g.key === "sticheraric"
                            ? "2 a 4 notas por sílaba (Kekragaria, Estiquiras, Doxastika)."
                            : "Longas linhas contemplativas (Querúbicos, Koinonika)."}
                      </p>
                      <button className={`w-full rounded-md ${g.color} py-1.5 text-xs font-semibold hover:brightness-105`}>
                        Ouvir {g.label.split(" ")[1]}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Explicit Microtonal Attractions Lab */}
            <div className="card-dark-panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-lit-gold">
                    Laboratório de Atrações Explícitas (Diesis / Yfesis)
                  </h3>
                  <p className="font-ui text-xs text-lit-text-secondary">
                    Aplique alterações de 2, 4 ou 6 moria em qualquer grau da escala diatônica.
                  </p>
                </div>
                <div className="flex gap-2 font-ui">
                  <button className="rounded-md bg-lit-gold px-3.5 py-1.5 text-xs font-semibold text-lit-bg">
                    Tocar Escala Alterada
                  </button>
                  <button
                    onClick={() => setAttrOffsets([0, 0, 0, 0, 0, 0, 0])}
                    className="rounded-md border border-lit-muted/60 bg-lit-bg px-3 py-1.5 text-xs text-lit-text"
                  >
                    Zerar Atrações
                  </button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7 font-ui">
                {NOTE_NAMES.slice(0, 7).map((name, idx) => {
                  const off = attrOffsets[idx];
                  const totalMoria = GENUS_SCALES.diatonic[idx] + off;
                  return (
                    <div
                      key={name}
                      className="rounded-md border border-lit-gold/25 bg-lit-bg p-3 text-center"
                    >
                      <div className="font-display text-base font-bold text-lit-gold">{name}</div>
                      <div className="font-mono text-[11px] text-lit-text-secondary">
                        {totalMoria}m ({off >= 0 ? "+" : ""}{off}m)
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-1">
                        <button
                          onClick={() =>
                            setAttrOffsets((prev) => {
                              const next = [...prev];
                              next[idx] = Math.max(-6, next[idx] - 2);
                              return next;
                            })
                          }
                          className="rounded bg-stone-800 py-1 text-[11px] font-bold text-lit-text hover:bg-lit-red"
                        >
                          -2
                        </button>
                        <button
                          onClick={() => {
                            // play note
                          }}
                          className="rounded bg-lit-gold/20 py-1 text-[11px] font-bold text-lit-gold hover:bg-lit-gold hover:text-lit-bg"
                        >
                          ♪
                        </button>
                        <button
                          onClick={() =>
                            setAttrOffsets((prev) => {
                              const next = [...prev];
                              next[idx] = Math.min(6, next[idx] + 2);
                              return next;
                            })
                          }
                          className="rounded bg-stone-800 py-1 text-[11px] font-bold text-lit-text hover:bg-lit-gold hover:text-lit-bg"
                        >
                          +2
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: PROSÓDIA & PROSOMIA */}
        {activeTab === "prosodia" && (
          <section className="tab-panel hidden space-y-6">
            <div className="card-liturgical">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-lit-gold/30 pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-lit-bg">
                    Estúdio de Prosódia: Automela &amp; Prosomia (Módulo 11)
                  </h2>
                  <p className="rubric">
                    Encaixe textos novos em português nas fórmulas tradicionais sem partitura escrita,
                    preservando as sílabas tônicas.
                  </p>
                </div>
                <select
                  value={automelonKey}
                  onChange={(e) => setAutomelonKey(e.target.value)}
                  className="rounded-md border border-lit-bg/30 bg-white px-3 py-2 font-ui text-xs font-semibold text-lit-bg"
                >
                  {AUTOMELA_CATALOG.map((a) => (
                    <option key={a.key} value={a.key}>
                      Automelon: {a.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 rounded-md border border-lit-gold/40 bg-white/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="tone-badge">{automelon.badge}</span>
                    <h3 className="mt-1.5 font-display text-base font-bold text-lit-bg">
                      {automelon.title}
                    </h3>
                  </div>
                </div>
                <p className="mt-2 font-ui text-xs text-lit-bg/80">{automelon.rule}</p>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="space-y-3">
                  <label
                    htmlFor="prosomion-input"
                    className="block font-ui text-xs font-bold uppercase tracking-wide text-lit-rubric"
                  >
                    Texto do Prosomion em Português
                  </label>
                  <textarea
                    id="prosomion-input"
                    rows={3}
                    value={prosodyText}
                    onChange={(e) => setProsodyText(e.target.value)}
                    className="w-full rounded-md border border-lit-gold-dark/40 bg-white p-3 font-display text-sm text-lit-bg focus:border-lit-red focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2 font-ui">
                    <button
                      onClick={analyzeProsody}
                      className="rounded-md bg-lit-red px-4 py-2 text-xs font-semibold text-[#f0e6d2] hover:bg-lit-red-dark"
                    >
                      Mapear Sílabas e Tônicas
                    </button>
                  </div>
                  <p className="font-ui text-[11px] text-lit-bg/70">
                    Dica: clique em qualquer palavra mapeada ao lado para alternar manualmente se ela
                    recebe apoio tônico na cadência.
                  </p>
                </div>

                <div className="rounded-md border border-lit-gold/40 bg-white/90 p-4">
                  <div className="mb-2 flex items-center justify-between font-ui text-xs">
                    <span className="font-bold text-lit-bg">Encaixe Prosódico (Recitação → Cadência)</span>
                    <span className="font-mono text-lit-rubric">
                      {prosodyTokens.length} palavras
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5" id="prosody-tokens">
                    {prosodyTokens.map((tok, idx) => (
                      <button
                        key={idx}
                        onClick={() =>
                          setProsodyTokens((prev) => {
                            const next = [...prev];
                            next[idx].stressed = !next[idx].stressed;
                            return next;
                          })
                        }
                        className={`prosody-tok flex flex-col items-center rounded border px-2.5 py-1.5 text-center transition ${tok.stressed ? "border-lit-red bg-rose-50 text-lit-rubric font-bold" : "border-lit-gold/40 bg-lit-parchment text-lit-bg"}`}
                      >
                        <span className="font-ui text-[10px] uppercase opacity-75">
                          {automelon.cadenceSeq[
                            tok.stressed
                              ? Math.min(7, automelon.reciteIdx + 1)
                              : automelon.reciteIdx
                          ]}
                        </span>
                        <span className="font-display text-sm">{tok.word}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: SIMULADOR DE TYPIKON */}
        {activeTab === "typikon" && (
          <section className="tab-panel hidden space-y-6">
            <div className="card-liturgical">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-lit-gold/30 pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-lit-bg">
                    Montador de Folha de Ofício (Typikon Prático)
                  </h2>
                  <p className="rubric">
                    Combine os 5 livros litúrgicos (Horologion, Octoechos, Menaion, Triodion e
                    Pentecostarion) para preparar Vésperas e Matinas.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 font-ui">
                  <select
                    value={typikonTone}
                    onChange={(e) => setTypikonTone(e.target.value)}
                    className="rounded-md border border-lit-bg/25 bg-white px-3 py-2 text-xs font-semibold text-lit-bg"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((t) => (
                      <option key={t} value={String(t)}>
                        Tom da Semana: {t}º Tom
                      </option>
                    ))}
                  </select>
                  <select
                    value={typikonScenario}
                    onChange={(e) => setTypikonScenario(e.target.value as any)}
                    className="rounded-md border border-lit-bg/25 bg-white px-3 py-2 text-xs font-semibold text-lit-bg"
                  >
                    <option value="ordinary">Cenário 1: Domingo Comum</option>
                    <option value="saint">Cenário 2: Domingo com Festa de Santo (Menaion)</option>
                    <option value="lent">Cenário 3: Domingo da Grande Quaresma (Triodion)</option>
                    <option value="pascha">Cenário 4: Tempo Pascal (Pentecostarion)</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 font-ui text-[11px]">
                <span className="rounded bg-stone-800 px-2 py-0.5 font-semibold text-stone-100">Horologion</span>
                <span className="rounded bg-lit-gold px-2 py-0.5 font-semibold text-lit-bg">Octoechos</span>
                <span className="rounded bg-lit-red px-2 py-0.5 font-semibold text-[#f0e6d2]">Menaion</span>
                <span className="rounded bg-purple-900 px-2 py-0.5 font-semibold text-purple-100">Triodion</span>
                <span className="rounded bg-emerald-800 px-2 py-0.5 font-semibold text-emerald-100">Pentecostarion</span>
              </div>

              <div id="typikon-sheet" className="mt-4 space-y-2.5">
                {toneRows.map((row, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-lit-gold/35 bg-white/85 p-3"
                  >
                    <div>
                      <div className="font-display text-sm font-bold text-lit-bg">
                        {i + 1}. {row.part}
                      </div>
                      <p className="mt-0.5 font-ui text-xs text-lit-bg/80">{row.detail}</p>
                    </div>
                    <span className={`rounded px-2 py-0.5 font-ui text-[11px] font-semibold ${bookColors[row.book]}`}>
                      {row.book}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Typikon Quiz */}
            <div className="card-dark-panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-lit-gold">
                    Quiz de Domínio de Typikon (Módulo 12)
                  </h3>
                  <p className="font-ui text-xs text-lit-text-secondary">
                    Teste decisões reais de estante no cruzamento de livros.
                  </p>
                </div>
                <span className="tone-badge">Acertos: {quizCorrect} / {quizTotal}</span>
              </div>
              <div className="mt-4 rounded-md border border-lit-gold/25 bg-lit-bg p-4">
                <p id="typikon-q-text" className="font-display text-sm font-semibold text-lit-parchment">
                  {quizItem.question}
                </p>
                <div id="typikon-q-opts" className="mt-3 grid gap-2 sm:grid-cols-2 font-ui">
                  {quizItem.options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const correct = i === quizItem.correctIndex;
                        setQuizTotal((t) => t + 1);
                        if (correct) setQuizCorrect((c) => c + 1);
                        setQuizFeedback(
                          correct
                            ? `Correto! ${quizItem.explanation}`
                            : `Revise a regra: ${quizItem.explanation}`,
                        );
                        setTimeout(() => {
                          setQuizIdx((i) => i + 1);
                          setQuizFeedback("");
                        }, 2600);
                      }}
                      className="rounded-md border border-lit-gold/30 bg-[#211d19] p-3 text-left text-xs text-lit-text hover:border-lit-gold"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {quizFeedback && (
                  <p id="typikon-q-fb" className="mt-3 min-h-[1.25rem] font-ui text-xs text-lit-gold">
                    {quizFeedback}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: CERTIFICAÇÃO & ADMIN */}
        {activeTab === "certificacao" && (
          <section className="tab-panel hidden space-y-6">
            <div className="card-dark-panel flex flex-wrap items-center justify-between gap-3 p-4 font-ui">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-lit-gold">
                  Simulação do Fluxo Completo (D1 + R2 + Cloudflare Access)
                </span>
                <p className="text-xs text-lit-text-secondary">
                  Alterne entre a área do aluno (gravação e envio) e a fila de revisão parish-admin.
                </p>
              </div>
            </div>
            <CertificationRecorder />
          </section>
        )}
      </main>

      <footer className="mt-10 border-t border-stone-700 bg-[#12100e] py-5">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-stone-500">
          <p className="font-display">Paróquia São Jorge</p>
          <p className="mt-1">Igreja Ortodoxa Antioquena de Curitiba · ☩</p>
        </div>
      </footer>
    </div>
  );
}
