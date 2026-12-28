'use client';

import React, { useState } from 'react';
import { NOTE_NAMES, type IsokratimaStep } from '@sao-jorge/shared';

export type ScoreDisplayMode = 'neumes' | 'parallagi' | 'melos';

export interface ByzantineScoreViewProps {
  title: string;
  subtitle?: string;
  steps: readonly IsokratimaStep[];
  activeIndex?: number;
  byzHtmlContent?: string | null;
  onPlay?: () => void;
}

export function ByzantineScoreView({
  title,
  subtitle,
  steps,
  activeIndex = -1,
  byzHtmlContent = null,
  onPlay,
}: ByzantineScoreViewProps) {
  const [mode, setMode] = useState<ScoreDisplayMode>('melos');

  return (
    <div className="card-liturgical">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lit-gold/30 pb-3">
        <div>
          {subtitle ? <div className="rubric text-xs">{subtitle}</div> : null}
          <h3 className="font-display text-lg font-bold text-lit-bg">{title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-ui">
          {(['neumes', 'parallagi', 'melos'] as const).map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={
                mode === m
                  ? 'rounded-md bg-lit-red px-2.5 py-1.5 text-xs font-semibold text-[#f0e6d2]'
                  : 'rounded-md border border-lit-bg/25 bg-white/80 px-2.5 py-1.5 text-xs text-lit-bg'
              }
            >
              {m === 'neumes' ? 'Só Neumas' : m === 'parallagi' ? 'Parallagi' : 'Português'}
            </button>
          ))}
          {onPlay ? (
            <button
              type="button"
              onClick={onPlay}
              className="rounded-md bg-lit-gold px-3.5 py-1.5 text-xs font-semibold text-lit-bg hover:brightness-105"
            >
              Ouvir (72 Moria)
            </button>
          ) : null}
        </div>
      </div>

      {byzHtmlContent ? (
        <div
          className="mt-4 rounded-md border border-lit-gold/40 bg-white/90 p-4 text-lit-bg"
          dangerouslySetInnerHTML={{ __html: byzHtmlContent }}
        />
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-md border border-lit-gold/40 bg-white/90 p-4">
          {steps.map((step, idx) => {
            const prevIson = idx > 0 ? steps[idx - 1].targetIson : -1;
            const showIson = idx === 0 || step.targetIson !== prevIson;
            const isActive = idx === activeIndex;
            const label =
              mode === 'neumes'
                ? '\u00A0'
                : mode === 'parallagi'
                  ? NOTE_NAMES[step.noteIdx]
                  : step.syllable;

            return (
              <div
                key={`${idx}-${step.syllable}`}
                className={`flex min-w-[60px] flex-col items-center rounded border px-2 py-2 transition ${
                  isActive
                    ? 'border-lit-red bg-lit-gold/30 -translate-y-0.5'
                    : 'border-lit-gold/35 bg-lit-parchment'
                }`}
              >
                <div className="h-4 font-ui text-[10px] font-bold text-lit-rubric">
                  {showIson ? `ISON: ${NOTE_NAMES[step.targetIson]}` : ''}
                </div>
                <div className="my-1 font-display text-sm font-bold text-lit-bg">
                  {NOTE_NAMES[step.noteIdx]}
                </div>
                <div className={`font-display text-xs font-semibold ${mode === 'parallagi' ? 'text-lit-rubric' : 'text-lit-bg'}`}>
                  {label}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
