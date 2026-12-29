# PersonalMax · plano de produto

O objetivo é reduzir o tempo entre escolher o aluno e ele abrir a ficha na academia. A especificação inicial anexada é a referência de produto. Suas observações de mercado são hipóteses de partida, sem nova aferição de preços ou demanda.

## Ordem de entrega e critérios de aceite

1. **Base e privacidade.** Implementar sessões do personal, alunos, catálogo com mídias e persistência. Cada conta enxerga seus dados e as fichas que o responsável compartilhou explicitamente. A demonstração começa preenchida com dados fictícios e fica isolada por sessão. Uma conta nova começa sem alunos.
2. **Montagem.** Organizar alunos, ficha e biblioteca em três colunas no desktop e painéis acessíveis no celular. Localizar por nome, sinônimo, equipamento ou músculo. Adicionar, editar pelo teclado, ordenar, duplicar exercícios, treinos e semanas. Salvar e reaplicar modelos. Permitir cadastro de exercício e envio de mídia própria. A recarga preserva o rascunho.
3. **Entrega segura.** Separar rascunho de versão publicada. Confirmar nome e treino, gerar link individual imprevisível, permitir copiar ou abrir no WhatsApp, visualizar, baixar PDF, consultar histórico, desfazer e revogar. Uma edição pendente não altera o link.
4. **Uso na academia.** Abrir a página sem conta. Oferecer tema escuro e claro, mídia silenciosa, série, repetição, carga, descanso automático, histórico e data retroativa. Após abertura online, suportar treino sem rede e sincronização sem duplicatas. O personal acompanha os registros.
5. **Verificação.** Testar a API com banco temporário e os fluxos completos no Chromium em larguras de desktop e celular. Verificar PDF, isolamento, edição, publicação, progresso, recarga offline, reconexão e revogação. Registrar limitações e modo de operação no README.

## Decisões para este ciclo

- Fluxo gratuito sem anúncios, cartão ou limite comercial de alunos. Cada treino da semana tem seu próprio link. Um link republicado conserva o endereço até revogação. Quem o recebe tem permissão para ler a ficha e registrar sessões. O personal decide com quem compartilhá-lo.
- Aplicação web React e TypeScript, API Node e SQLite em disco local para uma instância. A página pública carrega só a ficha autorizada e o necessário para executar o treino. O servidor valida a propriedade dos dados. O aparelho mantém progresso e fila local.
- As fichas de exemplo servem para demonstrar o editor. A prescrição fica a cargo do profissional.

## Etapa 2 entregue na versão 0.2

A partir da validação informada pelo usuário, a segunda etapa acrescentou marca própria, acompanhamento e controle financeiro. O [guia de gestão](GESTAO.md) descreve uso e limites. O editor continua como tela inicial. As contas antigas e as publicações já emitidas permanecem compatíveis. Nenhum preço foi definido.

| Entrega | Critério verificado |
| --- | --- |
| Acompanhamento | Detectar ausência de registro e vencimento, adiar e reativar avisos, preparar contato individual |
| Financeiro | Registrar valor em centavos, repetir uma cobrança, dar baixa e reabrir sem transferir dinheiro |
| Marca própria | Aplicar identidade visual na próxima publicação e no PDF, manter o link antigo e recuperar o logo offline |
| Privacidade | Manter dados financeiros e telefone fora do conteúdo da ficha pública |

## Etapa 3 entregue na versão 0.3

O [guia de montagem e avaliação](PRODUTIVIDADE.md) descreve os fluxos, os limites e os cuidados com dados sensíveis.

| Entrega | Critério verificado |
| --- | --- |
| Planilhas | Ler Excel e CSV no navegador, reconhecer colunas, tratar nomes incertos e adicionar fichas revisadas sem apagar treinos |
| Assistente de IA | Usar inferência local e filtros de equipamento, excluir exercícios, ajustar séries e salvar somente rascunhos |
| Avaliação física | Comparar medidas, editar histórico, exportar relatório e separar anamnese do PDF e do link do aluno |
| Continuidade | Conferir versões publicadas, acesso por conta, exclusão, funcionamento offline e layout móvel |

## Etapa 4 entregue na versão 0.4

O [guia de operação e privacidade](AVALIACOES-E-IMPORTACAO.md) descreve a migração, os limites e os cuidados com a chave.

| Entrega | Critério verificado |
| --- | --- |
| PDF | Reconhecer tabelas e linhas compactas no navegador e conferir a ficha importada antes de adicionar |
| Ditado | Transcrever áudio em português no servidor, permitir correções e manter a geração manual |
| Dobras cutâneas | Conferir equações de três e sete pontos, revalidar a estimativa no servidor e detalhar o protocolo no relatório |
| Fotos | Confirmar autorização por imagem, comparar posição e data, proteger contra acesso por outra conta e excluir com a avaliação |
| Atualização | Migrar avaliações antigas em transação, preservar revisões e testar a reabertura com a chave correspondente |

## Etapa 5 entregue na versão 0.5

O [guia da equipe](EQUIPE.md) descreve os papéis de responsável e professor, as permissões por aluno e a recuperação de acesso.

| Entrega | Critério verificado |
| --- | --- |
| Estúdios | Convidar por código associado ao e-mail, aceitar uma vez, alterar permissões, cancelar e sair |
| Acesso mínimo | Verificar consulta, edição e publicação por aluno no servidor e manter os dados privados fora da equipe |
| Edição compartilhada | Salvar semanas, detectar conflitos, preservar links e registrar alterações dos professores |
| Recuperação | Redefinir senha com código de uso único, renovar o código e invalidar as sessões anteriores |
| Continuidade | Abrir um banco de teste da versão 0.4 com a mesma chave e conferir conta, ficha, link e avaliação |

## Etapa 6 entregue na versão 0.6

O [guia de privacidade](PRIVACIDADE.md) descreve os controles para o titular. O [guia de operação](OPERACAO.md) cobre instalação, atualização e restauração.

| Entrega | Critério verificado |
| --- | --- |
| Exportação | Reautenticar e abrir cópias por conta ou aluno, com imagens privadas opcionais e isolamento entre alunos |
| Exclusão | Confirmar impacto, encerrar sessões e desativar links preservando os dados de outros estúdios |
| Aluno | Consultar o aviso de privacidade, remover a cópia local e reabrir a ficha pela rede |
| E-mail | Confirmar o endereço e trocar a senha com códigos de finalidade e uso únicos por SMTP local com TLS |
| Operação | Atualizar e restaurar banco de teste da 0.5, executar a imagem Docker sem privilégios e conferir conversão de mídia e IA |

## Etapa 7 entregue na versão 0.7

O [guia do piloto](PILOTO.md) descreve o ciclo gratuito, as métricas e o roteiro de validação em campo.

| Entrega | Critério verificado |
| --- | --- |
| Primeiros passos | Ocultar e reabrir o guia, cadastrar um aluno, aplicar modelo e confirmar o destinatário |
| Planos | Ativar e trocar de plano, expirar sem cobrança e continuar usando o link publicado |
| Relatórios | Consultar períodos, conferir sessões e atividade de professores e baixar CSV |
| Pesquisa | Iniciar sem coleta, aceitar, contabilizar por conta e excluir as contribuições ao sair |
| Administração | Restringir por conta e sessão, aprovar ou recusar pedidos e impedir decisão duplicada |

## Etapa 8 entregue na versão 0.8

O [teste de montagem](VALIDACAO.md) permite realizar o piloto com a mesma ficha fictícia em todas as sessões.

| Entrega | Critério verificado |
| --- | --- |
| Simulação | Montar oito exercícios em ordem, corrigir o destinatário e simular a primeira série sem alterar o cadastro |
| Comparação | Informar o tempo habitual, calcular a diferença individual e baixar o resultado em CSV |
| Privacidade | Exigir aceite específico, substituir o último resultado, apagar a pedido e expirar em até 90 dias |
| Administração | Mostrar tempos medianos com pelo menos três contribuições e limitar a comparação a respostas pareadas |
| Abertura | Testar o link do aluno em cinco contextos vazios no Chromium e verificar mediana de até dois segundos no cenário documentado |

## Etapa 9 entregue na versão 0.9

A [biblioteca](BIBLIOTECA.md) reúne 260 exercícios em oito categorias e mantém os identificadores dos 88 exercícios anteriores.

| Entrega | Critério verificado |
| --- | --- |
| Mídia | Conferir arquivos e créditos dos 114 vídeos e 146 pares de fotos |
| Busca | Filtrar por categoria, músculo, equipamento e presença de vídeo, incluindo os exercícios próprios |
| Prescrição | Sugerir cardio por duração e respeitar restrições de equipamento nos novos objetivos |
| Ficha | Reproduzir o vídeo e alternar fotos no celular após recarregar sem rede, com cache restrito à ficha |

## Etapa 10 entregue na versão 1.0

A [evolução](EVOLUCAO.md) reúne histórico por exercício, metas e alertas para revisão pelo profissional.

| Entrega | Critério verificado |
| --- | --- |
| Aluno | Registrar repetições, esforço e dificuldade, recarregar sem rede e enviar após reconexão |
| Calendário | Contar cada dia uma vez, incluir retroativos e excluir interrupções |
| Personal | Comparar carga e volume, acompanhar recordes e localizar alunos com alertas |
| Progressão | Exigir quatro dias comparáveis, limitar o aumento a 2,5% e suspender a sugestão diante de desconforto recente |
| Privacidade | Isolar relatos no servidor, conferir a exportação e recuperar a identidade dos exercícios da versão 0.9 |
| Biblioteca | Conferir 270 orientações, 124 vídeos, 146 pares de fotos e alternativas por equipamento |

## Etapa 11 entregue na versão 1.1

| Entrega | Critério verificado |
| --- | --- |
| [Periodização](PERIODIZACAO.md) | Gerar de duas a oito semanas com ajustes por exercício, recuperação opcional e revisão antes de publicar |
| [Técnicas de intensidade](TECNICAS.md) | Executar bi-set, tri-set, circuito, supersérie e drop-set, com pausas, cópia de modelos e detalhamento no PDF |
| Continuidade | Retomar uma sessão linear, usar a nova publicação, desfazer offline e sincronizar sem duplicar etapas |
| Evolução | Somar cada etapa com dados realizados e suspender sugestões de carga em séries sem histórico comparável |

## Etapa 12 · Versão 1.2

| Entrega | Critério verificado |
| --- | --- |
| [Substituições](SUBSTITUICOES.md) | Autorizar até três opções em linhas simples, recusar alternativas de outra ficha, retomar offline e distinguir prescrição de execução |
| [Portal do aluno](PORTAL.md) | Confirmar o e-mail, reunir links por vínculo, contar dias distintos, revogar sessões e preservar os links individuais |
| Privacidade | Remover convites, limitar o acesso entre titulares e exportar por aluno sem credenciais |

## Etapa 13 · Versão 1.3

| Entrega | Critério verificado |
| --- | --- |
| [Biblioteca](BIBLIOTECA.md) | Manter as 390 alterações da F05 e os 414 movimentos interativos em revisão, com separação no pacote de produção |
| [Restrições](RESTRICOES.md) | Aplicar exclusões por aluno e data local, incluindo alternativas, importação, IA e publicação por membros autorizados |
| Suspensão | Interromper ao reconectar, oferecer registro parcial e exigir nova publicação compatível para retomar o link |

## Etapa 14 · Versão 1.4

| Entrega | Critério verificado |
| --- | --- |
| [Agenda](AGENDA.md) | Reservar sem sobreposição, preservar horários locais em séries e permitir consulta individual no portal |
| [Lembretes](LEMBRETES.md) | Respeitar escolhas, fuso e silêncio, descartar eventos alterados e limitar as tentativas por entrega simulada |
| [OCR](OCR.md) | Preservar a ordem em PDF misto, cancelar o reconhecimento local e confirmar cada linha antes de salvar |

## Etapa 15 · Versão 1.5

| Entrega | Critério verificado |
| --- | --- |
| [Assinaturas e recebimentos de teste](PAGAMENTOS.md) | Verificar eventos, separar as contas, reconciliar renovação, baixa, disputa e estorno e preservar Pix e acesso às fichas |
| [Domínio de entrega](DOMINIOS.md) | Verificar controle, destino e TLS com simulador, revogar o atalho e manter o acesso oficial, inclusive ao PDF e ao modo offline |

## Etapa 16 · Versão 2.0

| Entrega | Critério verificado |
| --- | --- |
| [Planos alimentares privados](ALIMENTACAO.md) | Confirmar a identidade do profissional e a autorização específica, testar PDF vigente com varredura simulada, substituição, retirada, exportação e revogação |
| [Atividades do relógio](RELOGIO.md) | Testar origem simulada, fuso local, deduplicação, associação manual e perda de permissão sem alterar a evolução de força |

## Escopo de 1.1 a 2.0

A [especificação das 13 entregas](superpowers/specs/2026-12-27-personal-max-design.md) e o [plano por dependências](superpowers/plans/2026-12-27-personal-max.md) detalham o trabalho de 1.1 a 2.0. A versão 1.1 inclui F01 e F02. A 1.2 acrescenta F03 e F04. A 1.3 reúne a revisão interna de F05 e o controle de restrições de F06. A 1.4 integra a agenda e os lembretes no portal (F07 e F08), com OCR local no editor (F09). A 1.5 reúne conciliação de teste (F10) e endereços personalizados (F11). A 2.0 reúne o envio privado de documentos (F12) e a importação de relógios com simulador (F13). A homologação dos lotes F05 e dos 414 movimentos interativos continua pendente.

## Próximas etapas

O [plano de homologação e piloto da 2.0](superpowers/plans/2026-12-29-homologacao-piloto.md) organiza os ensaios, o registro das evidências e a decisão de abertura. O [guia de homologação](HOMOLOGACAO.md) indica o que cada ambiente pode oferecer. O resultado da rodada orientará a prioridade da próxima versão.

Entrevistar de 8 a 12 profissionais com diferentes rotinas, conforme a recomendação do anexo. Cronometrar a montagem da mesma ficha de oito exercícios na ferramenta atual e no PersonalMax, registrar erros de destinatário, tempo até a primeira série, dificuldades de busca e perdas de progresso. Testar em academias com sinal intermitente e em aparelhos de entrada. Repetir a medição de abertura em aparelhos físicos e comparar com o ensaio automatizado de 2 s. O projeto não recebeu dados detalhados de entrevistas ou de medição em campo.

Validar interesse antes de definir preços. Avaliar a adoção das seções de gestão. Conduzir um piloto controlado e medir o fluxo de montagem e entrega. Configurar e validar domínio, TLS, entregabilidade do remetente, monitoramento e backups externos em infraestrutura autorizada. Homologar OCR em celular de entrada e Web Push em aparelhos autorizados. Garantir continuidade das fichas já entregues após qualquer mudança de plano. Não operar carteira. Antes da operação comercial, revisar LGPD, base legal, retenção, exclusão de dados, direitos das mídias, backups e segurança operacional.
