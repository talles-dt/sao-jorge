import Link from "next/link";

export async function generateStaticParams() {
  return [
    { slug: "fundamentos-vocais" },
    { slug: "recitativo-liturgico" },
    { slug: "isokratima-respostas" },
    { slug: "horologion-escuta" },
    { slug: "notacao-escala-diatonica" },
    { slug: "tons-diatonicos-1" },
    { slug: "tons-diatonicos-2" },
    { slug: "tons-cromaticos" },
    { slug: "tons-enarmonicos-isokratima" },
    { slug: "atracoes-generos" },
    { slug: "prosodia-automela" },
    { slug: "typikon-estante" },
  ];
}

export default async function ModuloPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let modules: Array<{ slug: string; level: string; module_number: number; title: string; objective: string; mastery_criterion: string }> = [];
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

  const module = modules.find((m) => m.slug === slug);
  const idx = modules.findIndex((m) => m.slug === slug);
  const prev = idx > 0 ? modules[idx - 1] : null;
  const next = idx >= 0 && idx < modules.length - 1 ? modules[idx + 1] : null;

  if (!module) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-3xl text-lit-gold">Módulo não encontrado</h1>
        <Link href="/octoechos" className="text-lit-gold hover:underline">Voltar ao currículo →</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <nav className="mb-8 flex gap-4 text-sm text-lit-text-secondary">
        {prev ? (
          <Link href={`/octoechos/modulo/${prev.slug}`} className="hover:text-lit-gold transition-colors">
            ← Módulo {prev.module_number}: {prev.title}
          </Link>
        ) : (
          <span className="text-lit-muted">Início do currículo</span>
        )}
        <Link href="/octoechos" className="ml-auto hover:text-lit-gold transition-colors">
          Currículo completo →
        </Link>
        {next ? (
          <Link href={`/octoechos/modulo/${next.slug}`} className="hover:text-lit-gold transition-colors">
            Módulo {next.module_number}: {next.title} →
          </Link>
        ) : (
          <span className="text-lit-muted">Último módulo</span>
        )}
      </nav>

      <article className="card-liturgical p-8">
        <div className="flex justify-between items-baseline mb-6">
          <div>
            <span className="tone-badge mb-2 block inline-block">Módulo {module.module_number}</span>
            <h1 className="font-display text-3xl text-lit-gold">{module.title}</h1>
            <p className="text-lit-text-secondary mt-1">{module.level}</p>
          </div>
          <span className="text-lit-muted text-xs uppercase tracking-wider">Octoechos Antioquino</span>
        </div>

        <h2 className="font-display text-xl text-lit-text mb-4">Objetivo</h2>
        <p className="text-lit-text-secondary mb-6">{module.objective}</p>

        <h2 className="font-display text-xl text-lit-text mb-4">Critério de domínio</h2>
        <p className="text-lit-text-secondary mb-8">{module.mastery_criterion}</p>

        <div className="pt-6 border-t border-stone-700">
          <h3 className="font-display text-lg text-lit-gold mb-3">Conteúdo do módulo</h3>
          <p className="text-lit-text-secondary">
            O conteúdo estático deste módulo (notação bizantina, neumas e partituras
            ByzHtml) é versionado em Git e será carregado conforme a estante paroquial
            libera cada lição.
          </p>
        </div>
      </article>
    </div>
  );
}
