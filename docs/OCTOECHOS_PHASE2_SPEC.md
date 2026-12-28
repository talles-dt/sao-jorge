# Especificação Técnica (Etapa 2 / Nível 2): Cantor Funcional (Módulos 5 a 9)

**Repositório alvo:** `talles-dt/sao-jorge` (incremental sobre a Etapa 1 já mergeada na `main`)
**Referência visual e interativa aprovada:** `docs/prototype/octoechos-nivel2.html`

## 1. Escopo da PR 2

Esta entrega completa os recursos pedagógicos e interativos do **Nível 2 (Módulos 5 a 9)** sobre a infraestrutura D1/R2/KV e os motores de áudio 72-moria/YIN criados na Etapa 1:

1. **Banco de 24 Cadências nos 8 Tons (`packages/shared/src/octoechosLevel2.ts`):**
   - 3 cadências estruturadas por tom (imperfeita, perfeita e final), com graus em 72 *moria*, *ison* alvo e chave SRS (`t{1..8}-{imp|perf|fin}`) para a fila `cadence` da tabela `octoechos_srs_cards`.
2. **Catálogo Expandido de Notação (Módulos 7 e 8):**
   - 15 sinais adicionais (saltos compostos, sinais temporais compostos, *aphona* expressivos e as 4 *fthorai* modais) com sequência de demonstração em 72 *moria* e registro na fila `neume` do SRS.
3. **Drill de *Isokratima* Modal (Módulo 9):**
   - 8 frases estruturadas (1 por tom) com mapa de trocas de *ison* (`targetIson` por sílaba), suporte a controle via teclado (`1`-`4`) e cálculo de precisão em tempo real.
4. **Catálogo das 32 Peças Âncora + `ByzantineScoreView.tsx`:**
   - Manifesto declarativo `packages/web/content/octoechos/anchors-32.json` cobrindo as 4 peças padrão por tom (*Apolytikion*, *Kekragarion*, *Estiquira*, *Prokeimenon*), com chaves R2 (`octoechos/ref/tone-{1..8}/{slug}.opus`) e caminhos para exportações `.byz.html` do **Neanes** (fonte SBMuFL).
   - Componente React `packages/web/components/octoechos/ByzantineScoreView.tsx` com alternância entre **Só Neumas**, **Neumas + *Parallagi*** e **Neumas + Português** e destaque sincronizado com o playback em 72 *moria*.
5. **Leitura à Primeira Vista em *Parallagi* com YIN:**
   - Gerador puro `generateParallagiPhrase` em `@sao-jorge/shared` integrado ao `detectPitchYin` (da Etapa 1) para avançar o cursor nota a nota mediante sustentação afinada (tolerância `<= 2.2 moria` por ~10 quadros).

## 2. Alinhamento com o Design System de `sao-jorge`

Manter estritamente os tokens de `packages/web/tailwind.config.mjs` e `packages/web/app/globals.css`:
- Fundo principal `bg-lit-bg` (`#1a1714`), cartões em pergaminho `.card-liturgical` (`#f5f0e8` com texto `text-lit-bg`), rubricas `.rubric` (`#7a1515`), badges `.tone-badge` (`#c4a35a`), barra/ações primárias `bg-lit-red` (`#8b1a1e`) e tipografia `font-display` (`Noto Serif`) + `font-ui`.

## 3. Integração da Fonte `Neanes` (SBMuFL) e `ByzHtml`

1. Adicionar `Neanes.otf` (repositório `neanes/sbmufl`) em `packages/web/public/fonts/Neanes.otf` e declarar `@font-face` em `globals.css`.
2. Quando um arquivo `.byz.html` exportado do Neanes estiver presente no campo `byzHtmlContent` de uma peça, `ByzantineScoreView.tsx` renderiza o markup `ByzHtml` diretamente; enquanto o `.byz.html` não for adicionado para os demais tons, o componente usa o modo declarativo tocável em 72 *moria* sem quebrar a experiência.

## 4. Checklist de Implementação para a PR 2

1. Copiar `packages/shared/src/octoechosLevel2.ts` e re-exportar em `packages/shared/src/index.ts`.
2. Copiar `packages/web/content/octoechos/anchors-32.json` e `packages/web/components/octoechos/ByzantineScoreView.tsx`.
3. Criar/atualizar as sub-rotas ou abas em `packages/web/app/octoechos/` (Cadências, Isokratima Modal, Fthorai & Notação, 32 Peças & Leitura YIN) seguindo `docs/prototype/octoechos-nivel2.html`.
4. Conectar os botões de avaliação SM-2 (`again`, `hard`, `good`, `easy`) ao endpoint `POST /api/octoechos/srs/review` (com fallback `localStorage` para usuários não autenticados).
5. Validar com `npm run type-check`, `npm --workspace @sao-jorge/api test` e `npm run build:web`.
