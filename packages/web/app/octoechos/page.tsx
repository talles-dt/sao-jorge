import Link from "next/link";

const OCTOECHOS_TONES = [
  { id: 1, short: "1º Tom", genusLabel: "Diatônico", apichima: "Ananes", maqam: "Bayātī" },
  { id: 2, short: "2º Tom", genusLabel: "Cromático Brando", apichima: "Neanes", maqam: "Huzām / Sīkāh" },
  { id: 3, short: "3º Tom", genusLabel: "Enarmônico", apichima: "Nana", maqam: "Ajam" },
  { id: 4, short: "4º Tom", genusLabel: "Diatônico", apichima: "Legetos / Agia", maqam: "Sīkāh / Rast" },
  { id: 5, short: "1º Plagal", genusLabel: "Diatônico", apichima: "Aneanes", maqam: "Bayātī / Ḥusaynī" },
  { id: 6, short: "2º Plagal", genusLabel: "Cromático Duro", apichima: "Necheanes", maqam: "Ḥijāz" },
  { id: 7, short: "Grave (Varis)", genusLabel: "Enarmônico / Diatônico", apichima: "Aanes", maqam: "Ajam / Irāq" },
  { id: 8, short: "4º Plagal", genusLabel: "Diatônico", apichima: "Neagie", maqam: "Rast" },
];

const LEVELS: Record<string, { label: string; range: string }> = {
  reader: { label: "Nível 1 — Leitor (Anagnostis)", range: "Módulos 1–4" },
  cantor_functional: { label: "Nível 2 — Cantor funcional (Psaltis)", range: "Módulos 5–9" },
  cantor_autonomous: { label: "Nível 3 — Cantor autônomo (Psaltis pleno)", range: "Módulos 10–12" },
};

export default async function OctoechosPage() {
  let modules: Array<{ id: string; slug: string; level: string; module_number: number; title: string; objective: string }> = [];
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/octoechos/modules`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      modules = data.modules ?? [];
    }
  } catch {
    modules = [];
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-12 text-center">
        <h1 className="text-4xl font-display text-lit-gold">Octoechos Antioquino</h1>
        <p className="mt-3 text-lit-text-secondary max-w-2xl mx-auto">
          Plataforma de aprendizado do canto bizantino antioquino — 3 níveis, 12 módulos, escala de 72 moria (Comissão Patriarcal de 1881).
        </p>
      </header>

      <section className="mb-14">
        <h2 className="font-display text-2xl text-lit-gold mb-6">Os 8 tons</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {OCTOECHOS_TONES.map((t) => (
            <div key={t.id} className="card-liturgical p-4 text-center">
              <span className="tone-badge mb-2 block inline-block">{t.id}º Tom</span>
              <div className="font-display font-bold text-lit-text">{t.short}</div>
              <p className="text-[10px] text-lit-muted mt-1 leading-tight">{t.genusLabel}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-14">
        <h2 className="font-display text-2xl text-lit-gold mb-6">Currículo por nível</h2>
        <div className="space-y-6">
          {Object.entries(LEVELS).map(([level, info]) => {
            const mods = modules.filter((m) => m.level === level).sort((a, b) => a.module_number - b.module_number);
            return (
              <div key={level} className="card-liturgical p-6">
                <div className="flex justify-between items-baseline mb-4">
                  <div>
                    <span className="font-display font-bold text-lit-gold">{info.label}</span>
                    <p className="text-xs text-lit-muted">{info.range}</p>
                  </div>
                  <span className="tone-badge">{mods.length} módulos</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {mods.map((m) => (
                    <Link
                      key={m.slug}
                      href={`/octoechos/modulo/${m.slug}`}
                      className="block p-3 bg-lit-bg rounded border border-lit-muted text-left hover:bg-lit-parchment hover:text-lit-bg transition-colors"
                    >
                      <div className="text-xs text-lit-muted uppercase tracking-wider">Módulo {m.module_number}</div>
                      <h3 className="font-display text-sm font-bold text-lit-text">{m.title}</h3>
                      <p className="text-[11px] text-lit-text-secondary mt-1 line-clamp-2">{m.objective}</p>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="text-center">
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/octoechos/lab" className="bg-lit-red text-white font-display font-bold px-6 py-3 rounded hover:bg-lit-red-dark transition-colors">
            Ir ao laboratório de áudio →
          </Link>
          <Link href="/octoechos/revisao" className="border border-lit-muted text-lit-text font-display font-bold px-6 py-3 rounded hover:bg-lit-parchment hover:text-lit-bg transition-colors">
            Minha revisão SRS →
          </Link>
          <Link href="/octoechos/certificacao" className="border border-lit-gold text-lit-gold font-display font-bold px-6 py-3 rounded hover:bg-lit-gold hover:text-lit-bg transition-colors">
            Enviar certificação →
          </Link>
        </div>
      </section>
    </div>
  );
}
