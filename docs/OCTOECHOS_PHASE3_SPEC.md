# Especificação Técnica (Etapa 3 / Nível 3): Cantor Autônomo, Typikon e Certificação

**Repositório alvo:** `talles-dt/sao-jorge` (fechamento completo dos 3 níveis e 12 módulos)
**Referência visual e interativa aprovada:** `docs/prototype/octoechos-nivel3.html`

## 1. Escopo da PR 3 (Etapa Final)

Esta PR fecha a trilha completa do Octoechos Antioquino com os Módulos 10, 11 e 12 e o fluxo real de certificação prática via R2 (`MEDIA`) + D1 (`DB`) + `parish-admin`:

1. **Módulo 10 (Modulações, Atrações e Três Gêneros) em `packages/shared/src/octoechosLevel3.ts`:**
   - Função pura `applyMoriaAttractions` para alterações explícitas (*diesis* / *yfesis* de -6 a +6 *moria*).
   - Frase de modulação interna por *fthora* (`MODULATION_DEMO_PHRASE`: Diatônico → Cromático Duro *Ḥijāz* → Diatônico) e comparador dos três gêneros (*irmológico*, *estiquirárico* e *papádico*).
2. **Módulo 11 (Prosódia em Português, *Automela* e *Prosomia*):**
   - Catálogo de 4 *automela* clássicos (`AUTOMELA_CATALOG`) + heurística `analyzePortugueseProsody(text)` com ajuste manual de apoios tônicos por clique e síntese em 72 *moria*.
3. **Módulo 12 (Simulador de *Typikon* Prático):**
   - Motor puro `buildTypikonServiceSheet(toneId, scenario)` cobrindo os 4 cenários reais (Domingo Comum, Domingo com Festa de Santo no *Menaion*, Grande Quaresma no *Triodion* e Tempo Pascal no *Pentecostarion*) com badges dos 5 livros litúrgicos + quiz de avaliação (`TYPIKON_QUIZ_QUESTIONS`).
4. **Fluxo de Certificação Prática (R2 + D1 + `parish-admin`):**
   - Componente `packages/web/components/octoechos/CertificationRecorder.tsx` usando `MediaRecorder` (`audio/webm`), pré-escuta e upload via `POST /api/octoechos/submissions` (`credentials: "include"`).
   - Rotas em `packages/api/src/octoechos/certificationRoutes.ts`:
     - `POST /api/octoechos/submissions` (salva áudio no R2 `MEDIA` e grava registro `pending` em `octoechos_submissions`).
     - `GET /api/octoechos/submissions` (histórico do aluno autenticado).
     - `GET /api/admin/octoechos/submissions` (fila `parish-admin` com dados do aluno).
     - `GET /api/admin/octoechos/submissions/:id/audio` (stream autenticado direto do R2).
     - `PATCH /api/admin/octoechos/submissions/:id` (aprova ou solicita revisão com `reviewer_notes` e, em caso de aprovação, executa `DB.batch` promovendo `octoechos_enrollments.current_level`).

## 2. Alinhamento com o Design System de `sao-jorge`

Manter estritamente os tokens de `packages/web/tailwind.config.mjs` e `packages/web/app/globals.css`:
- Fundo `bg-lit-bg` (`#1a1714`), cartões `.card-liturgical` (`#f5f0e8` com `text-lit-bg`), rubricas `.rubric` (`#7a1515`), `.tone-badge` (`#c4a35a`), barra/ações `bg-lit-red` (`#8b1a1e`) e tipografia `font-display` (`Noto Serif`) + `font-ui`.

## 3. Checklist de Implementação para a PR 3

1. Copiar `packages/shared/src/octoechosLevel3.ts` e re-exportar em `packages/shared/src/index.ts`.
2. Copiar `packages/api/src/octoechos/certificationRoutes.ts` e registrar os endpoints no router do Worker (`packages/api/src/index.ts`), conectando a autenticação de sessão (`octoechos_sessions`) e o middleware `parish-admin` (`jose` / Cloudflare Access).
3. Opcional: disparar e-mail de notificação via Resend quando uma submissão for aprovada ou receber pedido de revisão.
4. Copiar `packages/web/components/octoechos/CertificationRecorder.tsx` e montar as páginas/abas do Nível 3 e do painel admin seguindo `docs/prototype/octoechos-nivel3.html`.
5. Validar com `npm run type-check`, `npm --workspace @sao-jorge/api test` e `npm run build:web`.
