'use client';

import React, { useRef, useState } from 'react';
import { CERTIFICATION_MILESTONES, type OctoechosLevel } from '@sao-jorge/shared';

export interface CertificationRecorderProps {
  onSubmitted?: () => void;
}

export function CertificationRecorder({ onSubmitted }: CertificationRecorderProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function toggleRecording() {
    setMessage(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      if (timerRef.current) clearInterval(timerRef.current);
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
      };
      recorderRef.current = rec;
      rec.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } catch {
      setMessage('Não foi possível acessar o microfone. Verifique as permissões do navegador.');
    }
  }

  async function handleUpload() {
    if (!audioBlob) return;
    const milestone = CERTIFICATION_MILESTONES[selectedIdx];
    setSubmitting(true);
    setMessage(null);

    try {
      const form = new FormData();
      form.append('level', milestone.level as OctoechosLevel);
      form.append('milestoneKey', milestone.milestoneKey);
      form.append('durationSeconds', String(seconds));
      form.append('audio', audioBlob, `${milestone.milestoneKey}.webm`);

      const res = await fetch('/api/octoechos/submissions', {
        method: 'POST',
        credentials: 'include',
        body: form,
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? 'Falha ao enviar gravação.');
      }

      setAudioBlob(null);
      setPreviewUrl(null);
      setSeconds(0);
      setMessage('Gravação enviada com sucesso para revisão do mestre de coro.');
      onSubmitted?.();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Erro ao enviar gravação.');
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="card-liturgical space-y-4 font-ui">
      <div className="border-b border-lit-gold/30 pb-3">
        <h3 className="font-display text-lg font-bold text-lit-bg">Enviar Prova Prática (Certificação)</h3>
        <p className="rubric">Grave no navegador em WebM e envie diretamente para a fila de revisão paroquial.</p>
      </div>

      <div>
        <label htmlFor="octoechos-milestone" className="block text-xs font-bold uppercase text-lit-rubric">
          Marco de Certificação
        </label>
        <select
          id="octoechos-milestone"
          value={selectedIdx}
          onChange={e => setSelectedIdx(Number(e.target.value))}
          className="mt-1.5 w-full rounded-md border border-lit-bg/25 bg-white px-3 py-2 text-xs font-semibold text-lit-bg"
        >
          {CERTIFICATION_MILESTONES.map((m, idx) => (
            <option key={m.milestoneKey} value={idx}>{m.label}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void toggleRecording()}
          className="rounded-md bg-lit-red px-4 py-2 text-xs font-semibold text-[#f0e6d2] hover:bg-lit-red-dark"
        >
          {recording ? 'Parar Gravação' : 'Gravar Áudio'}
        </button>
        <span className="font-mono text-xs font-bold text-lit-bg">{mm}:{ss}</span>
      </div>

      {previewUrl ? (
        <div className="space-y-3">
          <audio controls src={previewUrl} className="w-full" />
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleUpload()}
            className="rounded-md bg-lit-gold px-4 py-2 text-xs font-semibold text-lit-bg hover:brightness-105 disabled:opacity-50"
          >
            {submitting ? 'Enviando...' : 'Enviar para Revisão (R2)'}
          </button>
        </div>
      ) : null}

      {message ? <p className="text-xs font-medium text-lit-rubric">{message}</p> : null}
    </div>
  );
}
