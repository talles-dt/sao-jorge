"use client";

import { useState } from "react";

export default function CertificacaoPage() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; r2Key?: string } | null>(null);
  const [level, setLevel] = useState("reader");
  const [milestone, setMilestone] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fileInput = document.getElementById("audio-file") as HTMLInputElement | undefined;
    const file = fileInput?.files?.[0];
    if (!file) {
      setResult({ ok: false, message: "Selecione um arquivo de áudio." });
      return;
    }
    setUploading(true);
    setResult(null);
    try {
      const form = new FormData();
      form.append("level", level);
      form.append("milestone_key", milestone);
      form.append("audio", file);
      const res = await fetch("/api/octoechos/submissions", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Falha no upload: ${res.status}`);
      }
      const data = await res.json();
      setResult({ ok: true, message: "Áudio enviado e submetido para revisão paroquial.", r2Key: data.r2_key });
    } catch (err: unknown) {
      setResult({ ok: false, message: (err as Error).message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-display text-lit-gold">Certificação — envio de gravação</h1>
        <p className="mt-2 text-lit-text-secondary">Grave um trecho e envie para avaliação da estante.</p>
      </header>

      <form onSubmit={handleSubmit} className="card-liturgical p-6 space-y-5">
        <div>
          <label className="block text-sm font-ui text-lit-text-secondary mb-2">Nível</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full bg-lit-bg border border-lit-muted text-lit-text rounded px-3 py-2 font-ui"
          >
            <option value="reader">Reader (Anagnostis)</option>
            <option value="cantor_functional">Cantor funcional (Psaltis)</option>
            <option value="cantor_autonomous">Cantor autônomo (Psaltis pleno)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-ui text-lit-text-secondary mb-2">Marco de certificação</label>
          <input
            id="milestone-key"
            type="text"
            value={milestone}
            onChange={(e) => setMilestone(e.target.value)}
            placeholder="Ex.: apolytikion-tom-1"
            className="w-full bg-lit-bg border border-lit-muted text-lit-text rounded px-3 py-2 font-ui"
          />
        </div>
        <div>
          <label className="block text-sm font-ui text-lit-text-secondary mb-2">Áudio (WebM/Opus)</label>
          <input
            id="audio-file"
            type="file"
            accept="audio/webm,audio/opus,audio/*"
            className="block w-full text-lit-text text-sm font-ui"
          />
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="w-full bg-lit-red text-white font-display font-bold py-3 rounded hover:bg-lit-red-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {uploading ? "Enviando…" : "Enviar gravação para revisão"}
        </button>
      </form>

      {result && (
        <div className={`mt-6 p-4 rounded ${result.ok ? "bg-lit-parchment text-lit-bg border border-lit-gold" : "bg-lit-bg text-lit-text border border-lit-red"}`}>
          <p className="font-display">{result.message}</p>
          {result.r2Key && <p className="mt-1 text-xs text-lit-muted">Arquivo: {result.r2Key}</p>}
        </div>
      )}
    </div>
  );
}
