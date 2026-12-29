# Plano de implementação da homologação e do piloto do PersonalMax 2.0

> **Execução com Superpowers** · Leia a especificação e use `superpowers:executing-plans` ou `superpowers:subagent-driven-development`, tarefa por tarefa. Marque `- [ ]` na cópia privada ao confirmar o resultado.

**Objetivo** · Dar ao titular evidência para decidir se abre o piloto controlado, o que pode incluir e qual problema merece o próximo ciclo.

**Arquitetura** · Quatro verificações formam a base da rodada. Oito frentes opcionais têm pareceres independentes e alternativas seguras. A equipe usa o produto existente, registra ensaios fora do Git e confronta os resultados com entrevistas e uso voluntário.

**Tecnologias** · Node.js 24, TypeScript, SQLite, Playwright, Chromium, Git LFS, FFmpeg, FFprobe, OpenSSL e planilha XLSX.

**Especificação** · [Homologação e piloto](../specs/2026-12-29-homologacao-piloto-design.md) · [Entregas de 1.1 a 2.0](2026-12-27-personal-max.md)

## Restrições globais

- Usar Node.js 24, Git com histórico desde a 1.1, modelos do Git LFS, Chromium, FFmpeg, FFprobe e OpenSSL em uma cópia isolada.
- Usar somente dados fictícios de alunos. Manter identidades, chaves, PDFs, links privados, respostas individuais e evidências preenchidas fora do Git e da memória compartilhada.
- Preservar 270 exercícios, 124 vídeos e zero lotes aprovados na seleção inicial. Manter F05 e TalkToFit em revisão independente.
- Convidar de 8 a 12 profissionais após a decisão de abertura. Usar a mesma ficha de oito exercícios, sem carga, em ambas as ferramentas.
- Manter independentes a participação na entrevista, o registro local, a pesquisa de uso e o compartilhamento do teste no aplicativo.
- Exibir medianas a partir de três resultados válidos. Comparar ferramentas somente a partir de três pares válidos.
- Medir cinco aberturas em contextos novos. A referência emulada é mediana de até 2.000 ms. Separar os ensaios em aparelhos reais.
- Tratar cada decisão como específica da versão, configuração, ambiente e escopo examinados. Nenhum resultado automático autoriza publicação.

## Foco da revisão

1. Restauração de uma cópia anterior à exclusão. Dados removidos e links revogados devem permanecer indisponíveis após a reconciliação (B02).
2. Homônimos em contas diferentes. Conferir a pessoa escolhida e impedir que a sessão antiga abra o novo vínculo (B04).
3. Suspensão no meio de uma sessão offline. Aceitar uma única vez o registro parcial confirmado, sem contar um treino concluído (B04).
4. Três resultados e dois tempos habituais. Exibir a mediana interna e ocultar a comparação até o terceiro par (tarefa 5).
5. Retirada de apenas um aceite. Apagar o conjunto solicitado e preservar o outro conforme a preferência do participante (B03).

---

## Arquivos e fluxo de decisão

| Arquivo | Função |
| --- | --- |
| [HOMOLOGACAO.md](../../HOMOLOGACAO.md) | Regras de ambiente, operação e reversão. |
| [REGISTRO.md](../../piloto/REGISTRO.md) | Copiar uma ficha privada por cenário e uma síntese por decisão. |
| [ROTEIRO.md](../../piloto/ROTEIRO.md) | Conduzir a entrevista e preencher as três abas. |
| [2026-12-29-homologacao-piloto.xlsx](2026-12-29-homologacao-piloto.xlsx) | Duplicar fora do repositório. Usar **Decisões** para pareceres, **Campo** para tempos e **Aparelhos** para medições físicas. |

O produto permanece na 2.0. As referências a arquivos de código indicam o que verificar. Um defeito confirmado abre uma correção própria com um teste de regressão que falha pelo motivo esperado. Depois da correção mínima, repetir o teste e a tarefa 1. Revisar o diff e registrar cada correção autorizada em commit separado, sem evidências privadas.

Todo parecer registra código da frente, escopo, commit, ambiente, data, responsável, cenário negativo, resultado e referência da prova. **Conforme** exige todos os cenários daquela frente. Falta de acesso ou evidência mantém a pendência. Uma falha transversal interrompe a rodada conforme o [procedimento de retorno](../../piloto/REGISTRO.md#incidente-e-retorno).

| Janela proposta | Trabalho e dependência |
| --- | --- |
| Preparação | Engenharia executa B01. Operação prepara B02 e o titular prepara B03. Produto conclui B04 na instalação candidata. Ensaiar a planilha com dados sintéticos. |
| Dia da decisão | O titular avalia B01 a B04 na tarefa 6. Ensaiar H01 a H08 em separado, conforme acesso e escopo autorizado. |
| Primeira semana após abertura | Produto conduz duas sessões iniciais. Se o roteiro permanecer comparável, completar de 8 a 12 participantes incluindo os dois primeiros. |
| Dias 7 e 30 de cada ciclo | Acompanhar uso e renovação. Encerrar após o último ciclo observado ou documentar o acompanhamento incompleto. |

## Base para abrir a rodada

### Tarefa 1 · B01 · Reproduzir o pacote de produção

**Arquivos** · [Instalação](../../../README.md#obter-o-projeto), `package.json`, `tests/release.mjs`, `tests/upgrade.mjs` e `tests/opening.mjs`.

**Entrada → saída** · Clone completo do commit candidato → identificação do pacote, seleção, compatibilidade e cinco tempos em `test-results/opening.json`.

- [ ] 1. Identifique a revisão com `git rev-parse HEAD` e confira uma árvore limpa com `git status --short`.
- [ ] 2. Execute `git lfs fsck` após baixar os modelos. Espere `Git LFS fsck OK`.
- [ ] 3. Instale as dependências com `ONNXRUNTIME_NODE_INSTALL=skip npm ci` em ambiente isolado com Chromium disponível para Playwright.
- [ ] 4. Execute `npm run check`. A auditoria 3D, compilação interna, testes Node e roteiros do navegador devem terminar sem falhas. Não distribua esse pacote interno.
- [ ] 5. Execute `npm run check:release`. Exija 270 exercícios, 124 vídeos, zero lotes, mídia histórica acessível e ausência do visualizador interativo.
- [ ] 6. Execute `npm run check:upgrade` com a porta 4156 livre. Confirme atualização direta da 1.1 e via 1.2, 1.3, 1.4 e 1.5, com exportação e restauração nos dois caminhos.
- [ ] 7. Execute `npm run opening` sem tarefas concorrentes, com a porta 3931 livre. Registre as cinco leituras e a mediana. Acima de 2.000 ms, registre **Repetir** e investigue a causa.
- [ ] 8. Feche B01 em **Decisões**, linha 9, para o pacote de produção identificado.

### Tarefa 2 · B02 · Ensaiar operação e recuperação

**Arquivos** · [OPERACAO.md](../../OPERACAO.md), `tests/operationalMetrics.test.ts` e `tests/portal.test.ts`.

**Entrada → saída** · Pacote B01 em instalação de teste autorizada → ficha de restauração com tempos, suporte e alcance das verificações.

- [ ] 1. Rode `node --test tests/operationalMetrics.test.ts tests/portal.test.ts`. Exija zero falhas.
- [ ] 2. Confira HTTPS da origem oficial, IP do proxy imediato, cookies seguros e ausência de cache compartilhado nas respostas privadas.
- [ ] 3. Verifique `/api/health` e a leitura do SQLite. Confirme os alertas separados de indisponibilidade e espaço em disco com o suporte.
- [ ] 4. Teste a entrega SMTP apenas em caixa de teste previamente autorizada. Registre se o código recebido funciona, sem copiá-lo para a ficha.
- [ ] 5. Faça uma cópia externa cifrada dos dados fictícios e uploads com a instância de teste parada. Guarde a chave separadamente.
- [ ] 6. Reinicie a origem de teste após a cópia. Registre uma exclusão, uma revogação e uma nova sessão fictícia em uma ficha preservada.
- [ ] 7. Restaure em rede isolada com correio desativado. Exija `PRAGMA integrity_check` igual a `ok` e `PRAGMA foreign_key_check` sem linhas.
- [ ] 8. Reconcilie os eventos posteriores. Recuse a reabertura se o link voltar, o dado excluído reaparecer ou a nova sessão se perder. Confira a avaliação cifrada e a mídia preservada.
- [ ] 9. Registre em B02, linha 10, o tempo de recuperação e a confirmação do responsável pelo suporte.

### Tarefa 3 · B03 · Conferir direitos e retirada

**Arquivos** · [PRIVACIDADE.md](../../PRIVACIDADE.md), [PILOTO.md](../../PILOTO.md), `tests/privacy.test.ts`, `tests/field.test.ts` e `tests/pilot.test.ts`.

**Entrada → saída** · Seleção B01, instalação B02 e regras do titular → aviso revisado e prova de retirada por finalidade.

- [ ] 1. Execute `node --test tests/privacy.test.ts tests/field.test.ts tests/pilot.test.ts`. Exija zero falhas.
- [ ] 2. Confirme os direitos de uso das mídias iniciais e antigas necessárias às fichas. Bloqueie o escopo sem comprovação.
- [ ] 3. Valide finalidade, base legal, registro opcional, prazos, acesso e canais de retirada com o responsável por privacidade.
- [ ] 4. Em conta de teste, ative a pesquisa de uso e salve uma ficha. Compartilhe um resultado de montagem e saia da pesquisa de uso. No `piloto.json` da exportação integral, espere o resultado preservado e nenhuma marcação.
- [ ] 5. Repita na ordem inversa com nova atividade autorizada. **Apagar resultado** deve preservar a pesquisa de uso.
- [ ] 6. Ensaie a exclusão da conta fictícia e a retirada da cópia local, incluindo CSV, notas e tratamento dos backups.
- [ ] 7. Registre em B03, linha 11, o escopo permitido pelo aviso e pelas licenças.

### Tarefa 4 · B04 · Percorrer treino, portal e agenda

**Arquivos** · [Substituições](../../SUBSTITUICOES.md), [restrições](../../RESTRICOES.md), [portal](../../PORTAL.md), [agenda](../../AGENDA.md) e `tests/restrictionTabs.mjs`.

**Entrada → saída** · Instalação B02, duas contas e alunos fictícios homônimos → ficha de isolamento, histórico e retomada em aparelho de entrada.

- [ ] 1. Rode `node --test tests/substitutions.test.ts tests/restrictions.test.ts tests/portal.test.ts tests/calendar.test.ts`. Exija zero falhas, inclusive na recusa da alternativa exclusiva de outra ficha.
- [ ] 2. Publique uma ficha com alternativa autorizada para um homônimo. Confira destino, histórico e ausência da ficha no outro vínculo.
- [ ] 3. Meça cinco aberturas físicas em contextos novos por perfil, conforme [Aparelhos](../../piloto/ROTEIRO.md#aparelhos). Registre aparelho, navegador, conexão e eventuais impedimentos.
- [ ] 4. Simule uma troca entre séries sem rede. Reabra no mesmo navegador, conclua e reconecte. Exija uma sessão e a alternativa correta no histórico.
- [ ] 5. Em nova tentativa offline, suspenda a publicação por incompatibilidade. Ao reconectar, confira `423` e a ausência do motivo privado.
- [ ] 6. Confirme o envio parcial. Confira em `tests/restrictions.test.ts` que o reenvio preserva um único parcial, fora do volume e da frequência.
- [ ] 7. Republique uma versão compatível. Confira a retomada no mesmo endereço e a indisponibilidade da versão suspensa.
- [ ] 8. Substitua e depois revogue um convite descartável, sem dados a preservar. A sessão anterior deve perder acesso. O link público permanece independente e não abre o portal.
- [ ] 9. Dispute a mesma vaga em duas abas. Exija uma reserva. Confira fuso, remarcação e cancelamento.
- [ ] 10. Registre B04 na linha 12. Qualquer violação de isolamento ou perda confirmada exige contenção.

## Medição e abertura

### Tarefa 5 · Ensaiar a coleta sem participantes

**Arquivos** · [Modelo de dados](../../../src/fieldModel.ts), [agregação](../../../server/field.ts), [teste de montagem](../../VALIDACAO.md) e aba **Campo**.

**Entrada → saída** · `summarize(results: FieldResult[]): FieldSummary` → comparação da planilha com o servidor, em cópia descartável.

- [ ] 1. Execute na raiz. O comando deve sair com código zero.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { summarize } from './server/field.ts'
const rows = [[135000, 180], [26000, 20], [60000, null], [100000, 180]]
  .map(([assemblyMs, baselineSeconds], i) => ({
    assemblyMs, baselineSeconds, firstSetMs: 8500, wrongRecipient: i === 1, obstacle: null
  }))
assert.deepEqual(summarize(rows.slice(0, 2)), { count: 2 })
assert.equal(summarize(rows.slice(0, 3)).metrics.comparison, null)
const m = summarize(rows).metrics
assert.deepEqual([m.assemblyMs, m.firstSetMs, m.wrongRecipients], [80000, 8500, 1])
assert.deepEqual(m.comparison, { count: 3, savedMs: 45000 })
JS
```

- [ ] 2. Reproduza os quatro casos em **Campo**. Use **Sim**, **Habitual**, **Concluído**, a montagem em ms, 8.500 ms de primeira série, o habitual em segundos, **Sim** para erro só no segundo caso, dificuldade vazia e **Sem teste** em J. Deixe o terceiro habitual vazio.
- [ ] 3. Confira os quatro resultados. Espere três pares (F5), montagem de 80.000 ms (G5), série de 8.500 ms (I5), ganho mediano de 45.000 ms (J5) e um caso com erro (K5).
- [ ] 4. Limpe B a J do quarto caso. Devem restar três resultados, mediana interna de 60.000 ms e saldo vazio por haver dois pares.
- [ ] 5. Limpe o terceiro caso também. Com dois resultados, as medianas ficam vazias. Descarte esta cópia.

### Tarefa 6 · Decidir a abertura

**Arquivos** · [Registro de abertura](../../piloto/REGISTRO.md#decis%C3%A3o-de-abertura) e aba **Decisões**.

**Entrada → saída** · B01 a B04 e ensaio da tarefa 5 → decisão datada do titular e lista do escopo permitido.

- [ ] 1. Em cópia de teste, informe **Conforme** sem data ou evidência. A contagem da base deve ficar incompleta. Uma frente H não pode substituir uma B.
- [ ] 2. Confira os quatro pareceres reais da mesma configuração. Qualquer lacuna ou incidente transversal impede a abertura.
- [ ] 3. Identifique as frentes H autorizadas e exclua as demais do roteiro. Se uma alternativa segura for inviável, reavalie a abertura.
- [ ] 4. Registre a decisão do titular antes do primeiro convite. Se a decisão for repetir ou interromper, volte à frente afetada.

## Verificações opcionais

Cada tarefa abaixo entrega um parecer próprio em **Decisões**, na linha indicada. Use uma instalação de teste separada e somente permissões já concedidas para aquela verificação. Os testes locais devem terminar com zero falhas. Mantenha a [alternativa prevista](../specs/2026-12-29-homologacao-piloto-design.md#oito-decis%C3%B5es-independentes) enquanto faltarem provas externas.

### Tarefa 7 · H01 · Demonstrações F05

**Arquivos e interface** · [Revisão](../../biblioteca/REVISAO.md) e `docs/biblioteca/revisoes.json` → pareceres privados de execução e direitos por ID e assinatura, linha 14.

- [ ] 1. Execute `npm run library:audit -- --candidate`. Espere 600 exercícios, 400 vídeos, 200 pares, zero ausências e 390 em revisão.
- [ ] 2. Gere `test-results/revisao-biblioteca.zip` com `npm run library:review`. Calibre a análise com os 12 vídeos do piloto e o primeiro par, `pm015`.
- [ ] 3. Percorra três lotes consecutivos de 130, em grupos de 13. Confira trajetória, apoios, equipamentos, instruções e permissões por item. Inclua os 60 IDs antigos.
- [ ] 4. Simule a importação com `npm run library:import -- "$ARQUIVO_PARECERES"` usando o caminho privado do JSON exportado. Uma divergência ou mudança de assinatura exige nova conferência. Não use `--apply`. Mantenha os lotes em revisão até decisão específica.

### Tarefa 8 · H02 · TalkToFit

**Arquivos e interface** · [3D interativo](../../biblioteca/TALKTOFIT.md), `docs/biblioteca/talktofit.tsv` e `docs/biblioteca/revisoes-3d.json` → inventário independente, linha 15.

- [ ] 1. Execute `npm run motion:audit`. Confira 682 origens, 414 novos IDs, 828 animações e 828 imagens.
- [ ] 2. Em outra cópia interna, execute `npm run build` e `npm start`. Confira `ttf073` nos dois modelos, na comparação de execução e sem WebGL 2, quando as imagens devem continuar acessíveis.
- [ ] 3. Para cada ID, registre execução, orientações, procedência e permissão dos componentes. Qualquer lacuna impede a distribuição. A seleção de produção permanece inalterada.

### Tarefa 9 · H03 · Web Push

**Arquivos e interface** · [Lembretes](../../LEMBRETES.md) e `tests/reminders.test.ts` → contagem por aparelho e evento em **Aparelhos**, linha 16 de **Decisões**.

- [ ] 1. Execute `node --test tests/reminders.test.ts`. Sem VAPID, verifique o canal interno opcional.
- [ ] 2. Em aparelho autorizado, teste permissão e recusa. Confira um único aviso nos 60 minutos antes da aula e o vencimento a partir das 9h locais, sem plano ou valor.
- [ ] 3. Teste silêncio das 22h às 7h, remarcação, cancelamento, pagamento, saída e revogação. Confirme zero avisos indevidos por cenário.

### Tarefa 10 · H04 · OCR

**Arquivos e interface** · [OCR](../../OCR.md) e `tests/ocr.test.ts` → tempo, memória e divergências por aparelho, linha 17.

- [ ] 1. Execute `node --test tests/ocr.test.ts`. Prepare PDFs fictícios com texto nativo, varredura, página mista e trecho ilegível.
- [ ] 2. Confira linha a linha o original, inclusive vírgulas decimais e unidades. Não aceite uma prescrição ambígua.
- [ ] 3. Cancele uma leitura de 20 páginas no aparelho de entrada. Confira o rascunho preservado, nova tentativa, tempo e pico de memória.

### Tarefa 11 · H05 · Cobranças

**Arquivos e interface** · [Pagamentos](../../PAGAMENTOS.md) e `tests/billing.test.ts` → conciliação no ambiente de testes da Stripe e condições do titular, linha 18.

- [ ] 1. Execute `node --test tests/billing.test.ts`. Confira a separação entre assinatura da plataforma e recebimento direto na conta conectada.
- [ ] 2. No ambiente de testes autorizado, simule renovação, falha, **Encerrar tentativa recusada**, cancelamento, disputa e estorno. Compare cada estado com o provedor.
- [ ] 3. Reapresente eventos duplicados e fora de ordem. Exija ausência de baixa dupla ou reabertura incorreta. Registre a decisão sobre contrato, preço, carência e cancelamento. Não cobre valores reais.

### Tarefa 12 · H06 · Domínio

**Arquivos e interface** · [Domínios](../../DOMINIOS.md) e `tests/domains.test.ts` → prova de controle e reversão, linha 19.

- [ ] 1. Execute `node --test tests/domains.test.ts`. Use apenas um subdomínio de teste autorizado.
- [ ] 2. Confira TXT, CNAME, validade TLS e SNI no proxy. O atalho deve levar à ficha oficial sem compartilhar cookies ou cache privado.
- [ ] 3. Simule perda de controle e revogação. Verifique a suspensão do atalho, preservando o acesso oficial.

### Tarefa 13 · H07 · Alimentação

**Arquivos e interface** · [Alimentação](../../ALIMENTACAO.md) e `tests/nutrition.test.ts` → verificação de habilitação, privacidade e varredura real, linha 20.

- [ ] 1. Execute `node --test tests/nutrition.test.ts`. Confirme identidade, registro, atribuições, autorização do vínculo e prazos com os responsáveis.
- [ ] 2. Com ClamAV local atualizado, verifique um PDF fictício simples de até 5 MiB e 30 páginas. Teste recusa, leitura privada, substituição, exportação e retirada.
- [ ] 3. Indisponibilize o scanner de teste. Exija recusa do novo envio sem perder o anterior. Pause pela opção geral. A lista explícita `[]` com o módulo ligado remove autorias e PDFs.

### Tarefa 14 · H08 · Relógios

**Arquivos e interface** · [Relógio](../../RELOGIO.md) e `tests/wearables.test.ts` → avaliação da origem simulada e viabilidade de fabricante, linha 21.

- [ ] 1. Execute `node --test tests/wearables.test.ts`. No simulador, confirme permissão por 30 dias, fuso e deduplicação após nova importação.
- [ ] 2. Verifique associação manual sem alterar séries ou recordes. Revogue o acesso e comprove a interrupção de novas leituras.
- [ ] 3. Documente aparelhos utilizados, API oficial, custo, escopo mínimo e revogação. Mantenha qualquer adaptador real como decisão e homologação futuras.

## Campo e decisão final

### Tarefa 15 · Conduzir a rodada

**Arquivos e interface** · [Roteiro da equipe](../../piloto/ROTEIRO.md), `src/FieldTest.tsx` e `tests/field.mjs` → uma linha por participante com registro autorizado e lista separada de incidentes.

- [ ] 1. Após a decisão de abertura, convide os perfis previstos. Confirme as escolhas de participação e registro antes de medir.
- [ ] 2. Aplique a ficha de Ana Carvalho nas duas primeiras sessões, alternando a ferramenta inicial. Corrija ambiguidades do roteiro antes de ampliar. Separe os dados se o método mudar.
- [ ] 3. Complete a rodada com os demais profissionais. Cole apenas os cinco valores do CSV de montagem. Confira a primeira série e a retomada separadamente.
- [ ] 4. Trate cada linha marcada **Limpar** ou **Conferir**. Mantenha interrupções e tempos habituais ausentes fora das respectivas comparações.

### Tarefa 16 · Decidir o próximo ciclo

**Arquivos e interface** · [Piloto comercial](../../PILOTO.md), `tests/pilot.mjs` e [síntese da rodada](../../piloto/REGISTRO.md#s%C3%ADntese-da-rodada) → decisão do titular com limites, responsáveis e revisão agendada pela equipe.

- [ ] 1. Consulte quem aceitou o retorno nos dias 7 e 30 do ciclo individual. Registre a tarefa substituída por um relatório e o interesse em renovar. Na conta de teste, confirme que trocar de plano preserva o vencimento e que as fichas continuam acessíveis na volta ao Essencial.
- [ ] 2. Compare os agregados autorizados por período com as entrevistas. Distinga contas, profissionais e pares válidos. Registre ajuda, ordem das ferramentas, ausências e limites da amostra.
- [ ] 3. Classifique os problemas por risco, frequência observada e impacto. Priorize segurança e continuidade. Com dados insuficientes, proponha nova medição sem inferir preferência ou receita.
- [ ] 4. Aplique os [critérios de encerramento](../specs/2026-12-29-homologacao-piloto-design.md#interrup%C3%A7%C3%A3o-retorno-e-decis%C3%A3o). Registre **ampliar o escopo validado**, **corrigir e repetir** ou **interromper**. Cite o benefício demonstrado, as exclusões e a condição de retorno. A escolha de funcionalidades da 2.1 fica para essa decisão.
- [ ] 5. Encerre os acessos temporários e confira o descarte conforme B03. Não publique material preenchido.

## Referência local de 29/12/2026

Verificação em cópia isolada de [`79e3326`](https://github.com/dellanio/personal-max/commit/79e3326a5e1289deb7012614b3f97458a24c562c), Node.js 24.22.3 e Chromium 156.0.8078.79, com as dependências e modelos já instalados. Os resultados abaixo servem para comparação técnica. As fichas da instalação do piloto permanecem em branco.

| Ensaio | Resultado observado |
| --- | --- |
| `npm run check` | 255 testes Node aprovados, nenhum ignorado, 24 roteiros de navegador concluídos e 1.753 arquivos do inventário interativo conferidos. |
| `npm run library:audit -- --candidate` | 600 exercícios, 400 vídeos e 200 pares, sem ausências ou problemas técnicos. As 390 demonstrações aguardam revisão, assim como os 414 exercícios do inventário independente. |
| `npm run library:review` | Kit F05 íntegro, com 390 IDs em 30 grupos, 330 novos cadastros, 60 atualizações e 276 arquivos de vídeo. Os 12 vídeos de calibração já fazem parte do primeiro lote. |
| `npm run check:release` | 270 exercícios, 124 vídeos, zero lotes aprovados. |
| `npm run check:upgrade` | Atualização direta e por etapas desde a 1.1, com exportação e restauração em bases fictícias. |
| `npm run opening` | 1.119, 1.036, 1.062, 1.060 e 1.042 ms. Mediana de **1.060 ms** em emulação. |
