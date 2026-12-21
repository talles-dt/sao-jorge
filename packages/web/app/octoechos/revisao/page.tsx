"use client";

import { useEffect, useState } from "react";

export default function RevisaoPage() {
  const [due, setDue] = useState<Array<{ card_key: string; queue: string; due_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/octoechos/srs/due", { credentials: "include" });
        if (!res.ok) throw new Error(`Falha ao buscar revisão: ${res.status}`);
        const data = await res.json();
        setDue(data.due ?? []);
      } catch (e: unknown) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-display text-lit-gold">Revisão SRS — Cartões vencidos</h1>
        <p className="mt-2 text-lit-text-secondary">Repetição espaçada para neumas, tons e cadências.</p>
      </header>

      {loading ? (
        <p className="text-center text-lit-muted py-8">Carregando cartões vencidos…</p>
      ) : error ? (
        <div className="card-liturgical p-6 text-center">
          <p className="text-lit-rubric">{error}</p>
          <p className="mt-2 text-sm text-lit-muted">Faça login por magic link para acessar seus cartões.</p>
        </div>
      ) : due.length === 0 ? (
        <div className="card-liturgical p-6 text-center">
          <p className="text-lit-text">Não há cartões vencidos no momento.</p>
          <p className="mt-2 text-sm text-lit-muted">Volte mais tarde ou revise módulos concluídos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {due.map((card) => (
            <div key={card.card_key} className="card-liturgical p-4">
              <div className="flex justify-between items-baseline mb-2">
                <span className="font-display font-bold text-lit-gold">{card.card_key}</span>
                <span className="tone-badge">{card.queue}</span>
              </div>
              <p className="text-sm text-lit-text-secondary">Vencido em: {new Date(card.due_at).toLocaleDateString("pt-BR")}</p>
              <div className="mt-4 flex gap-2">
                {["again", "hard", "good", "easy"].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => {
                      fetch("/api/octoechos/srs/review", {
                        method: "POST",
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ cardKey: card.card_key, queue: card.queue as any, rating: rating as any }),
                      }).then(() => setDue(due.filter((c) => c.card_key !== card.card_key)));
                    }}
                    className="px-2 py-1 rounded text-xs font-ui border border-lit-muted bg-lit-bg text-lit-text hover:bg-lit-parchment hover:text-lit-bg transition-colors"
                  >
                    {rating}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
