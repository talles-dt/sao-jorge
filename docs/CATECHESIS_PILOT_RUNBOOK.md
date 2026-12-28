# Catequese V3 — preparação da turma piloto

## Material e operação

Os 24 roteiros completos estão na tabela privada `catechesis_v3_lessons` do D1. O arquivo editorial local é gerado em `private/catechesis-v3.json` e fica fora do Git. Cada registro conserva o nome e SHA-256 do Markdown de origem. O acesso ao roteiro do catequista exige autenticação da equipe. A área do aluno entrega a síntese e a homilia vinculada somente para matrícula ativa no módulo correspondente.

A equipe administra inscrições, links e gravações. O curso não registra disciplina espiritual e não cria tarefas ordinárias para o sacerdote. Serviço no Altar e Canto Bizantino são trilhas opcionais independentes, com preparação própria.

## Piloto fechado

1. Criar a turma Básica em rascunho. Confirmar datas e horários com a coordenação antes de abrir inscrições.
2. Conferir os oito encontros, a sala presencial, a transmissão, a acessibilidade e a moderação online.
3. Com uma conta de teste autorizada, abrir temporariamente a inscrição em ambiente de teste, registrar e aprovar a inscrição. Confirmar o recebimento do link de uso único e a sessão no mesmo domínio.
4. Associar uma sala de teste e verificar o acesso a partir de 30 minutos antes do início até o fim. Testar acesso negado fora da janela.
5. Associar uma gravação de teste autorizada ao Cloudflare Stream. Confirmar reprodução com assinatura e bloqueio após 30 dias. Nunca publicar um vídeo de aluno sem consentimento.
6. Encerrar o teste, revisar logs sem dados pessoais e registrar o resultado. Manter a turma de produção em rascunho até a confirmação da abertura.

## Calendário proposto

O pacote editorial propõe os domingos de 09 e 23 de maio, 06 e 20 de junho, 04 e 18 de julho e 01 e 15 de agosto de 2027 para o Básico. A hora e os responsáveis seguem pendentes de confirmação local. Intermediário e Avançado têm propostas no pacote editorial. A coordenação deve conferir festas e feriados antes de fixar o calendário.

## Validações locais

`npm test --workspace=@sao-jorge/api` verifica conteúdo, autenticação auxiliar e proxy. Para o ensaio integrado, aplicar as migrações D1 locais e iniciar o Worker em 8789 com persistência em `/tmp/sao-catechesis-pilot-state`. Iniciar Pages dev em 8790 com o binding local `CATECHESIS_LOCAL_ORIGIN=http://127.0.0.1:8789` e executar `node scripts/test-catechesis-pilot.mjs`. O ensaio cria dados fictícios somente no D1 local. A aprovação e o token são simulados no banco. Entrega real de e-mail, Cloudflare Access e reprodução assinada exigem validação com recursos autorizados.

## Pendências locais

Pe. Samaan confirma edições bíblicas e litúrgicas, dados históricos paroquiais e questões doutrinais locais. A coordenação confirma calendário, equipe, sala, links, consentimento e conta/vídeo de teste. O painel administrativo usa a entrada protegida pelo Cloudflare Access no Worker: `https://sao-jorge-api.talles-f1e.workers.dev/admin/catequese`. Não abrir inscrições antes de concluir essas verificações.
