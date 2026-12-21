# Especificação Técnica: Plataforma de Aprendizado do Octoechos Antioquino

**Repositório alvo:** `talles-dt/sao-jorge` (monorepo `packages/{web,api,shared}`)
**Stack:** Next.js 15 (App Router) + React 19 + Tailwind CSS v3 + Cloudflare Workers + D1 + R2 (`MEDIA`) + KV (`DAY_CACHE`) + Resend + Cloudflare Access (`parish-admin`)
**Referência visual e sonora validada:** `docs/prototype/octoechos-lab.html`

## 1. Objetivo do Produto e Currículo Mestre

Capacitar um iniciante absoluto, na tradição antioquina (Novo Método de notação bizantina e escalas de 72 *moria* da Comissão Patriarcal de 1881), em **3 níveis e 12 módulos**:

- **Nível 1: Formação de Leitor (*Anagnostis*)** (Módulos 1 a 4): fundamentos vocais e percepção auditiva, dicção e recitativo litúrgico (*emmelis anagnosis*), *isokratima* básico e respostas fixas, estrutura do *Horologion* e escuta das 3 famílias do Octoechos.
- **Nível 2: Formação de Cantor Funcional (*Psaltis*)** (Módulos 5 a 9): notação bizantina (Novo Método) e escala diatônica (12-10-8-12-12-10-8), tons diatônicos I (4º Plagal e 1º Tom), tons diatônicos II (1º Plagal e 4º Tom + saltos compostos e *aphona*), tons cromáticos (2º Plagal 6-20-4 e 2º Tom 8-14-8 + *fthorai*), tons enarmônicos (3º Tom e *Varis*) + *isokratima* modal.
- **Nível 3: Formação de Cantor Autônomo (*Psaltis* Pleno)** (Módulos 10 a 12): atrações avançadas (*diesis*/*yfesis* de 2-6 *moria*), modulações e gênero papádico, prosódia em português (*automela* e *prosomia*), e *Typikon* prático (cruzamento de *Octoechos*, *Menaion*, *Triodion*, *Pentecostarion* e *Horologion*).

## 2. Alinhamento com os Padrões do Repositório `sao-jorge`

1. **Autenticação e sessão *first-party* (espelho de `catequeses/`):**
   - O frontend chama `const API = ""` com `credentials: "include"` aproveitando o *rewrite* do Next.js para o Cloudflare Worker.
   - Fluxo de *magic link* sem senha (`octoechos_magic_tokens` e `octoechos_sessions` com `token_hash` SHA-256 e `expires_at`), enviado via Resend.
   - **Acesso híbrido:** estudo dos módulos, laboratório de 72 *moria* e SRS funcionam imediatamente sem login via `localStorage`. Ao autenticar por *magic link*, o frontend sincroniza o `localStorage` no D1 e libera o envio de gravações para os marcos de certificação.
2. **Design System (alinhado exatamente a `tailwind.config.mjs`, `globals.css` e `layout.tsx`):**
   - **Tokens de cor:** fundo `lit-bg` (`#1a1714`), cartões em pergaminho `lit-parchment` (`#f5f0e8`) com texto `lit-bg`, barra de navegação `lit-red` (`#8b1a1e`) / `lit-red-dark` (`#5c1013`) com texto `#f0e6d2`, dourado `lit-gold` (`#c4a35a`) / `lit-gold-dark` (`#8b6914`), texto principal `lit-text` (`#d6c8b4`), secundário `lit-text-secondary` (`#a89a86`), `lit-muted` (`#6e6258`) e rubricas `lit-rubric` (`#7a1515`).
   - **Tipografia:** `font-display` (`'Noto Serif', Georgia, 'Palatino Linotype', serif`) no corpo e títulos, `font-ui` (`system-ui, -apple-system, sans-serif`) em controles/badges e `font-arabic` (`'Noto Naskh Arabic'`) quando houver termos árabes.
   - **Classes de `globals.css`:** reutilizar `.card-liturgical` (`bg-lit-parchment text-lit-bg rounded-lg p-6`), `.tone-badge`, `.rubric`, `.lit-card` (hover lift) e `.lit-shimmer`, além de `@tabler/icons-react`, `framer-motion` e `MarkdownBody.tsx`.
3. **Banco de dados D1 (`DB`):**
   - Aplicar `packages/api/migrations/009_octoechos_platform.sql` via `npm run db:migrate`.
   - O conteúdo estático (currículo, definições de tons, neumas e partituras `ByzHtml`) fica versionado em Git; o D1 armazena apenas inscrições, progresso, cartões SRS e submissões de áudio.
4. **Mídia R2 (`MEDIA`) e Cache KV (`DAY_CACHE`):**
   - Áudios de referência: `octoechos/ref/tone-{1..8}/{slug}.opus`.
   - Gravações de certificação dos alunos: `octoechos/submissions/{enrollment_id}/{submission_id}.webm`.
   - Cron Trigger diário (`0 3 * * *` em `packages/api/wrangler.toml`): atualizar a chave `octoechos:week_tone` no `DAY_CACHE` com o tom da semana litúrgica.
5. **Revisão administrativa (`parish-admin`):**
   - Proteger `/api/admin/octoechos/*` com o mesmo middleware JWT do Cloudflare Access (`jose`) usado no painel `/admin`.

## 3. Contratos da API (`packages/api`)

| Método | Rota | Auth | Função |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/octoechos/today` | Pública | Retorna `octoechos:week_tone` do `DAY_CACHE` (fallback via cálculo em `@sao-jorge/shared`). |
| `GET` | `/api/octoechos/modules` | Pública | Lista os 12 módulos publicados (`octoechos_modules`). |
| `POST` | `/api/octoechos/auth/request` | Pública | Gera *magic token* (`token_hash`) e envia link via Resend para o e-mail informado. |
| `POST` | `/api/octoechos/auth/verify` | Pública | Valida token, cria `octoechos_sessions` e define cookie `HttpOnly; SameSite=Lax; Secure`. |
| `GET` | `/api/octoechos/me` | Cookie | Retorna perfil (`current_level`, `base_ni_hz`), progresso dos 12 módulos e contagem de cards SRS vencidos. |
| `PATCH` | `/api/octoechos/me/progress` | Cookie | Atualiza conclusão de módulo/drills ou faz merge inicial do `localStorage`. |
| `GET` | `/api/octoechos/srs/due` | Cookie | Retorna cards vencidos (`due_at <= CURRENT_TIMESTAMP`) nas filas `neume`, `ear_tone` e `cadence`. |
| `POST` | `/api/octoechos/srs/review` | Cookie | Aplica SM-2 (`applySrsReview` de `@sao-jorge/shared`) e atualiza `octoechos_srs_cards`. |
| `POST` | `/api/octoechos/submissions` | Cookie | Recebe áudio (`multipart/form-data`), salva no R2 (`MEDIA`) e insere registro `pending` em `octoechos_submissions`. |
| `GET` | `/api/admin/octoechos/submissions` | `parish-admin` | Lista gravações pendentes e fornece URL de stream autenticado. |
| `PATCH` | `/api/admin/octoechos/submissions/:id` | `parish-admin` | Aprova (`approved`) ou solicita revisão (`needs_revision`) com `reviewer_notes`; promove `current_level` ao fechar o marco. |

## 4. Motores de Cliente (`packages/web`)

- **Áudio Microtonal (`packages/web/components/octoechos/audio/isonSynth.ts`):**
  - Frequências calculadas exatamente em 72 *moria* ($f = f_0 \cdot 2^{m/72}$), com altura base de *Ni* ajustável e toggle comparativo 12-TET.
  - Síntese de *ison* contínuo com filtro passa-baixa suave e troca de nota sem clique (`setTargetAtTime`).
- **Captura de Microfone e Afinador em *Moria* (`packages/web/components/octoechos/audio/yinPitchDetector.ts`):**
  - `getUserMedia` com `echoCancellation: false`, `noiseSuppression: false` e `autoGainControl: false` (essencial para não cortar vogais sustentadas).
  - Cadeia passa-faixa (High-Pass 70 Hz + Low-Pass 1100 Hz) -> `AnalyserNode` com `fftSize = 4096` e `smoothingTimeConstant = 0`.
  - Algoritmo **YIN (CMND + interpolação parabólica)** com filtro de mediana de 5 quadros, suavização EMA, retenção de 400 ms, barra VU e controle de sensibilidade (RMS gate).
- **Notação Bizantina (`ByzHtml` + `Neanes` SBMuFL):**
  - Incluir a fonte `Neanes.otf` (padrão SBMuFL, repositório `neanes/sbmufl`) em `packages/web/public/fonts/`.
  - Criar `ByzantineScoreView.tsx` com alternância entre 3 modos: **Só Neumas**, **Neumas + *Parallagi*** e **Neumas + Português** (com marcações de troca de *ison*).

## 5. Checklist de Implementação para a PR

1. Copiar `packages/shared/src/octoechos.ts` e re-exportar em `packages/shared/src/index.ts`.
2. Copiar `packages/api/migrations/009_octoechos_platform.sql` e rodar `npm run db:local` / `npm run db:migrate`.
3. Integrar `packages/api/src/octoechos/routes.ts` no router principal (`packages/api/src/index.ts`) conectando o helper de envio de e-mail (Resend) e o middleware `parish-admin` já existentes.
4. Adicionar atualização da chave `octoechos:week_tone` no handler `scheduled` (Cron `0 3 * * *`).
5. Criar as rotas `packages/web/app/octoechos/{page.tsx,lab/page.tsx,revisao/page.tsx,certificacao/page.tsx,modulo/[slug]/page.tsx}` usando os módulos TypeScript de áudio (`isonSynth.ts`, `yinPitchDetector.ts`) e a referência de UI em `docs/prototype/octoechos-lab.html`.
6. Rodar `npm run type-check`, `npm --workspace @sao-jorge/api test` e `npm run build:web`.
