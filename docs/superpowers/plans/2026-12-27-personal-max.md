# Plano de implementação do PersonalMax · 1.1 a 2.0

> Para execução com Superpowers, usar `superpowers:executing-plans` ou `superpowers:subagent-driven-development`. As caixas registram o trabalho verificado. Cada seção pode ser entregue e revisada separadamente.

**Objetivo** · Levar os 13 itens à entrega gradual, iniciando por F01. As etapas técnicas e as aprovações externas são registradas separadamente. Consulte o [roteiro de homologação](../../HOMOLOGACAO.md) antes de ativar qualquer integração.

**Arquitetura** · Manter semanas, blocos e linhas como formato de edição. Preservar publicações versionadas e controlar acesso no servidor. Isolar integrações opcionais atrás de adaptadores com implementações simuladas para teste.

**Tecnologia** · Node 24, React, TypeScript, Zod, SQLite, Vite, Playwright, testes nativos do Node. Reutilizar as dependências da 1.0 para F01.

**Especificação** · [Regras e critérios dos 13 itens](../specs/2026-12-27-personal-max-design.md) · [Plano original](../../PLANO.md)

O [plano de homologação e piloto](2026-12-29-homologacao-piloto.md) retoma as oito pendências deste plano. Mantenha cada caixa aberta até que os critérios da entrega correspondente sejam cumpridos.

## Sequência e dependências

| Marco | Ordem de execução | Condição para liberar |
| --- | --- | --- |
| 1.1 | F01 ciclos → F02 técnicas | Publicações 1.0 intactas, histórico e execução offline compatíveis |
| 1.2 | F03 substituições após F02. F04 portal pode começar com a API da 1.0 | Alternativas aprovadas e isolamento de vínculos |
| 1.3 | F05 catálogo em lotes desde já. F06 combina famílias de F05 e alternativas de F03 | Conteúdo licenciado e exclusões respeitadas |
| 1.4 | F07 agenda após F04 → F08 notificações. F09 OCR independente | Sem conflitos de horário, avisos obsoletos ou duplicação de páginas |
| 1.5 | F10 assinaturas e recebimentos. F11 domínios em separado | Provedores de teste, autorização comercial e reversão ensaiada |
| 2.0 | F12 alimentação e F13 relógios após F04 | Escopo profissional validado e permissões por origem |

## Restrições e revisão

Em cada tarefa, escrever primeiro o teste descrito, rodá-lo e observar a falha esperada. Implementar, repetir o teste, executar `npm run check` e revisar o diff antes de um commit específico. Os testes de integração usam `tests/fixture.ts` e bancos temporários. Para cada novo fluxo, incluir recusa de outra conta, exportação e exclusão quando houver dados pessoais. Testar a interface no Chromium de 320 a 1440 px, teclado e foco. Não usar dados reais. Antes de ativar integrações externas, validar provedor e custos com o titular. Limites comuns e decisões funcionais estão na especificação.

Conferir especialmente cinco riscos que atravessam as entregas.

1. Arredondar 32,50 kg com passo de 2,5% deve produzir 33,31 kg, nunca 33,32 kg (F01).
2. Uma publicação antiga aberta antes da atualização mantém a ordem das séries ao reconectar (F01–F02).
3. Alternativa só existe em outra ficha do mesmo aluno. O servidor recusa seu identificador (F03–F04).
4. O evento chega duas vezes ou fora de ordem. Nenhuma cobrança, notificação ou atividade deve ser duplicada (F08, F10, F13).
5. Revogação entre a leitura e a confirmação bloqueia o acesso, inclusive em outro endereço (F04, F11, F12).

## F01 · Primeira entrega de ponta a ponta

### 1. Cálculo e proteção das prescrições

**Arquivos** · Criar `src/periodization.ts` e `tests/periodization.test.ts`. Estender `Week` em `src/model.ts`. Reutilizar `repTarget`, `validRow`, `cloneBlock`, `exerciseHistory` e `signals`.

- [x] Testar o exemplo de quatro semanas da especificação, cargas fracionárias, limites de nome e semana, sobrecarga acima de 9.999,99 kg, recuperação abaixo de 0,01 kg, base vazia e seleção vazia. Executar `node --test tests/periodization.test.ts` e confirmar a falha inicial.
- [x] Criar `CycleOptions` com nome, total, passo e recuperação em pontos-base. `cycleRows(base, logs, day)` identifica linhas elegíveis e motivo de bloqueio. `planCycle(base, rows, options, selected)` valida tudo e devolve prévia ou erro. `createWeeks(base, plan)` materializa a prévia validada com novos IDs. Somar cargas em centésimos inteiros.
- [x] Testar exclusão individual, mesmo exercício em duas fichas, peso corporal, exercícios por tempo, personalizados e sinais recentes. Verificar que 0% conserva o valor original e que editar uma cópia preserva a base e as irmãs. Reexecutar os testes até passarem e registrar o commit.

### 2. Persistência e versão da ficha

**Arquivos** · Alterar `server/schema.ts` e acrescentar testes em `tests/periodization.test.ts`. O fluxo usa as rotas existentes de workspace, equipe e publicação.

- [x] Publicar uma base e testar a gravação de novas semanas via `PUT /api/workspace`. Verificar que os metadados sobrevivem à leitura, que um conflito retorna 409 e que os links preservam a versão. Executar o teste isolado antes da mudança.
- [x] Validar `Week.cycle?` como objeto estrito com `id` UUID, `name` de 1 a 48 caracteres, `position` entre 1 e `total`, `total` entre 2 e 8, `changeBps` inteiro permitido para a posição. A recuperação só ocorre na última posição. Reusar o mesmo esquema no estúdio.
- [x] Recusar metadados incoerentes com 400, inclusive entre semanas do mesmo ciclo. Testar a remoção de uma semana intermediária. Confirmar que a publicação de cópia cria um novo token e omite o nome interno do ciclo. Reexecutar `node --test tests/periodization.test.ts tests/studios.test.ts` e registrar o commit.

### 3. Planejar, revisar e aplicar no editor

**Arquivos** · Criar `src/CyclePlanner.tsx`, `src/cycle.css` e `tests/periodization.mjs`. Integrar em `src/Trainer.tsx` e `package.json`. Atualizar `README.md`.

- [x] No Chromium, abrir **Opções de semana → Planejar ciclo**, conferir aluno e origem, cancelar e confirmar que nenhuma semana foi adicionada. Executar `npm run build && node tests/periodization.mjs` antes de integrar a ação.
- [x] Implementar prévia por treino e controle de linhas, com nome, semanas, incremento e recuperação. Mostrar valores em kg. Bloquear confirmação inválida e lote acima de 8 MiB antes de mudar o editor. Usar uma única alteração de workspace, abrir a primeira semana gerada e mostrar a procedência do ciclo.
- [x] Testar em larguras de 320 a 1440 px, conferir cargas, seleção, erro, desfazer e refazer, recarga e duplicação avulsa. Conferir o link anterior em paralelo. Testar retorno à seleção de origem em `src/useWorkspace.ts`, novo relato recebido no editor aberto, sessão expirada, erro de rede e conflito de edição. Incluir o roteiro no comando `npm run e2e`.
- [x] Rodar `npm run check`, depois `npm run opening` isolado. Revisar capturas, corrigir regressões, verificar `git diff --check` e registrar o commit com documentação.

## F02 · Ordem das séries e técnicas

- [x] Em `tests/techniques.test.ts`, usar asserções de ordem para cada técnica. Exigir `['A1','B1','A2','B2']`, transições de 5 s, volta de 60 s e pausas `[5,60,5,0]`. Reprovar sobreposições, cargas crescentes em drop-set e mais de 11.880 passos.
- [x] Criar `src/techniques.ts` com `compileSteps(block: Block): Step[]` e `Step` contendo linha, série, volta, etapa, carga, repetições e descanso. Exigir séries iguais antes de formar um grupo e testar rejeição de 3 + 4. Em `src/model.ts` e `server/schema.ts`, validar grupos e remapear identificadores na cópia. Em `src/periodization.ts`, preservar integralmente os grupos avançados sem reajustá-los.
- [x] Integrar agrupamento em `src/Editor.tsx`, rótulos em `src/pdf.ts` e execução em `src/Student.tsx`. Usar o compilador em `server/app.ts`, `server/logs.ts`, `src/evolution.ts` e `src/progression.ts`. Exigir versão do executor para fichas avançadas, inclusive ao sincronizar.
- [x] Testar no navegador interrupção, retroativo, desfazer, publicação e cache antigo. Rodar `node --test tests/techniques.test.ts tests/evolution.test.ts` e conferir o PDF e o volume de cada técnica.

## F03 · Substituição autorizada

- [x] Criar `tests/substitutions.test.ts`. Publicar fichas A e B para o mesmo aluno. Aceitar a alternativa de A em A, rejeitar a de B com 400 e uma versão revogada com 404.
- [x] Adicionar `Row.alternatives?` em `src/model.ts`, limitar a lista a três alternativas únicas por linha simples em `server/schema.ts` e revisar permissões de mídia em `server/app.ts`. Montar a seleção em `src/Editor.tsx` com `src/technique.ts`.
- [x] Incluir alternativas na biblioteca da publicação e no cache do aluno. Salvar a escolha no progresso em `src/Student.tsx`. Validar a mesma opção em todas as séries da linha e guardar prescrição e execução em `server/logs.ts`.
- [x] Rodar `node --test tests/substitutions.test.ts` e reproduzir a troca offline em `tests/substitutions.mjs`. Comparar volume do exercício escolhido e do original após um segundo envio.

## F04 · Portal

- [x] Criar `tests/portal.test.ts` para dois titulares, homônimos, convite de uso único, expiração, revogação e três links com apenas dois dias distintos de atividade.
- [x] Criar `server/portal.ts` com convites de 24 h, verificação via `server/mail.ts`, sessão própria e rotas de convite, troca, consulta e revogação. Guardar somente resumo do segredo. Cadastrar e-mail no vínculo, confirmar por código e reemitir em novos acessos. Trocar endereço invalida sessões e exige novo convite. Vínculo inclui conta, aluno e versão de acesso. Revalidar a sessão em cada requisição e limpar dados em `server/privacy.ts`.
- [x] Montar rota `/portal` em `src/main.tsx` e `src/Portal.tsx`. Reutilizar `src/Evolution.tsx` e o player. Separar namespace de cache por vínculo. Incluir a ação de convite em `src/Trainer.tsx`.
- [x] Rodar `node --test tests/portal.test.ts`. Testar em dois contextos de navegador o logout, a revogação durante a navegação e o acesso individual preservado.

A integração F07 na versão 1.4 acrescentou as próximas atividades da agenda ao portal. A versão 1.2 usa somente fichas publicadas e registros já existentes.

## F05 · Lotes da biblioteca

- [x] Inventariar a versão 1.1 e preparar o [plano de expansão](2026-12-27-biblioteca-600.md) e a [fila editorial](2026-12-27-biblioteca-600.xlsx) com 330 propostas de exercícios e 60 atualizações de mídia.
- [x] Ampliar `tests/api.test.ts` e `tests/evolution.test.ts` com o piso de cada lote e verificações de identidade, autoria, arquivos e orientação.
- [x] Registrar a origem e a licença dos candidatos em `public/creditos.txt` e `docs/biblioteca/revisoes.json`, converter a mídia para `public/media/`, cadastrar em `src/libraryData.ts` e mapear as famílias em `src/technique.ts`. Rejeitar arquivo sem origem ou duplicado.
- [x] Preparar o [kit de revisão interna](../../biblioteca/REVISAO.md) e separar os candidatos do catálogo de produção.
- [x] Verificar em teste o lote 1 com 380 exercícios e pelo menos 216 vídeos.
- [x] Verificar em teste o lote 2 com 490 exercícios e pelo menos 308 vídeos.
- [x] Verificar em teste o lote 3 com 600 exercícios e pelo menos 400 vídeos, mantendo cobertura visual de 100%. Registrar as contagens verificadas em `docs/BIBLIOTECA.md` a cada entrega.
- [ ] Obter as aprovações humanas de execução e direitos, publicar os lotes e confirmar a meta em produção.

## F06 · Restrições

- [x] Testar em `tests/restrictions.test.ts` que uma exclusão vence texto, voz, importação e alternativa. Fixar o relógio para conferir a validade inclusive até o final da data local escolhida.
- [x] Criar `server/restrictions.ts` com acesso do titular, conteúdo cifrado em `server/vault.ts` e revisão. Criar `src/restrictions.ts` para filtrar IDs, equipamento e família. Conferir no servidor antes da sugestão em `server/assist.ts` e antes de publicar em `server/app.ts`, inclusive por professor convidado.
- [x] Mostrar pendências e alternativas em `src/DraftTools.tsx` e `src/Trainer.tsx`. O professor recebe apenas a incompatibilidade necessária. Suspender links incompatíveis em transação. Em `src/Student.tsx`, distinguir suspensão de revogação e permitir envio parcial validado, incluindo reconexão de uma sessão da versão anterior. Testar suspensão e liberação por republicação. Testar `node --test tests/restrictions.test.ts` e confirmar que motivo e anamnese não aparecem no link ou PDF.

## F07 · Agenda

- [x] Criar `tests/calendar.test.ts` com reservas simultâneas, limites adjacentes, horário inválido, calendário recorrente e exceções.
- [x] Criar `server/calendar.ts` para ocorrências com versão, membro, aluno, fuso, início, fim e estado. Conferir vínculo e sobreposição em transação com a condição `inicio < novoFim && fim > novoInicio`. Expandir recorrência semanal com data final explícita e preservar o horário local.
- [x] Adicionar `src/Calendar.tsx` em `src/Management.tsx` e leitura autorizada no portal. Rodar `node --test tests/calendar.test.ts`. Exigir 409 para a segunda reserva e confirmar que marcar presença não incrementa treinos concluídos.

## F08 · Lembretes

- [x] Fixar relógio e transporte falso em `tests/reminders.test.ts`. Simular silêncio, recusa, inscrição expirada, erro temporário, evento remarcado e entrega duplicada.
- [x] Criar `server/reminders.ts` com preferências e fila por evento e versão. Conferir consentimento e versão antes do envio. Limitar a três tentativas antes de descartar ou vencer. Usar identificador estável de notificação para coalescer reentregas.
- [x] Integrar `src/NotificationSettings.tsx`, portal e worker gerado em `scripts/offline.mjs`. Rodar `node --test tests/reminders.test.ts`. Verificar recusa sem perda da agenda e término de sessão sem disparos posteriores.

- [ ] Homologar a entrega Web Push em aparelhos reais e nos provedores autorizados para o piloto.

## F09 · OCR

- [x] Criar casos de PDF misto, inclinado, ilegível e cancelado em `tests/ocr.mjs`. Conferir o valor decimal 12,5, a unidade e a página de origem.
- [x] Em `src/readPdf.ts`, separar páginas de texto das candidatas a OCR. Criar `src/ocr.worker.ts` com modelo local para português sob licença compatível, processar uma página por vez com limite de 4 milhões de pixels e abortar ao exceder os limites atuais.
- [x] Integrar revisão obrigatória em `src/DraftTools.tsx` e `src/importPlan.ts`. Rodar `node tests/ocr.mjs`, verificar ausência de upload e nenhuma alteração na semana até confirmar.

- [ ] Homologar OCR com documentos autorizados em aparelho de entrada antes do piloto, com medição de tempo, memória e cancelamento.

## F10 · Assinaturas e conciliação

- [x] Simular em `tests/billing.test.ts` evento duplicado, assinatura inválida, valor divergente, estorno e cancelamento seguido de evento atrasado. Separar conta comercial e conta do personal.
- [x] Criar `server/billing.ts` e adaptador do provedor com checkout hospedado e validação oficial de webhook. Guardar eventos únicos, reconciliar o estado com o provedor e aplicar a assinatura em `server/pilot.ts`. Adicionar a gestão do plano em `src/Pilot.tsx`.
- [x] Em segunda entrega, vincular recebimento direto à conta do personal em `src/Finance.tsx`. Preservar Pix manual. Testar `node --test tests/billing.test.ts tests/pilot.test.ts` contra o simulador.

- [ ] Validar com o titular o contrato, preços, cancelamento e carência. Repetir os cenários de [pagamentos](../../PAGAMENTOS.md) no sandbox autorizado, incluindo cancelamento de uma tentativa recusada, disputa e estorno. Manter cobranças reais desativadas.

## F11 · Domínios

- [x] Escrever `tests/domains.test.ts` com resolvedor e emissor de certificados simulados. Exercitar colisão, TXT incorreto, expiração e revogação concorrente.
- [x] Criar `server/domains.ts` com máquina de estados pendente, verificado, ativo, suspenso e revogado. Resolver apenas o host validado para o titular. Limitar hosts personalizados às rotas de entrega e aos recursos necessários. Separar cookies e cache por origem.
- [x] Expor instruções e teste de verificação em `src/BrandForm.tsx`. Rodar `node --test tests/domains.test.ts` e garantir que o endereço original segue válido após revogar o secundário.

- [ ] Validar um subdomínio de teste autorizado na borda da instalação, com DNS e TLS reais, revogação do endereço secundário e retorno ao oficial.

## F12 · Documentos alimentares

- [x] Testar em `tests/nutrition.test.ts` área privada, autorização, vigência, vínculo trocado e histórico de versões.
- [x] Criar papel de autoria independente do estúdio e testar a recusa ao personal sem vínculo profissional autorizado. Criar `server/nutrition.ts` com autor habilitado verificado, tamanho máximo de 5 MiB, validação de PDF, varredura, armazenamento privado cifrado, leitura autenticada sem cache e trilha de acesso. Integrar exportação e exclusão em `server/privacy.ts`.
- [x] Criar `src/Nutrition.tsx` no portal e tela do profissional habilitado. Rodar `node --test tests/nutrition.test.ts`. Verificar que nenhuma publicação de treino ou cache público inclui o documento.

- [ ] Validar o fluxo de documentos com profissional habilitado e jurídico, conferir credenciais e verificar o ClamAV real na infraestrutura autorizada.

## F13 · Importação de relógios

- [x] Criar `tests/wearables.test.ts` com fornecedor simulado, sessão perto da meia-noite, reenvio e desvinculação durante a sincronização.
- [x] Criar `server/wearables.ts` com adaptador de autorização, leitura incremental e revogação. Proteger credenciais fora do editor, validar o vínculo em cada lote e impor unicidade por origem e atividade. Guardar a atividade separadamente dos registros de força.
- [x] Criar `src/Wearables.tsx` no portal para revisar e associar treinos. Rodar `node --test tests/wearables.test.ts`. Recusar duplicatas e confirmar que uma corrida importada não altera o recorde de supino. Registrar no [guia de relógios](../../RELOGIO.md) a decisão de usar uma origem simulada neste protótipo.

- [ ] Levantar aparelhos do piloto e validar API oficial, permissão mínima, custos, revogação e privacidade com o titular antes de selecionar o fabricante.

## Homologação do catálogo interativo

- [ ] Concluir a revisão individual de execução e direitos dos [414 exercícios 3D do TalkToFit](../../biblioteca/TALKTOFIT.md). A aprovação de F05 é independente. Uma liberação posterior exige autorização explícita e ajuste da seleção de produção.
