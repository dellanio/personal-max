# PersonalMax depois da 1.0

**Escopo** · 13 entregas propostas sobre a base `ff5a3da`. A numeração serve para planejar versões. Só os itens marcados no [plano de execução](../plans/2026-12-27-personal-max.md) como verificados têm implementação nesta rodada.

## Decisão de produto

Reduzir o trabalho repetitivo do personal e permitir que o aluno treine mesmo sem rede. Preservar o editor como início, a publicação revisada, o acesso por link sem conta, o modo offline e o PDF gratuito. Um projeto de integração só entra em produção com credenciais do titular, ambiente de testes, monitoramento e opção de desligamento. Nenhuma etapa autoriza envio real de mensagens, compra de ativos, contratação, cobrança ou mudança de DNS.

### Abordagens consideradas

1. **Entregas de ponta a ponta no aplicativo atual.** Cada fluxo tem interface, estado, validação e testes. A evolução é incremental e as fichas antigas continuam válidas. É a escolha técnica proposta. Primeiro vamos gerar rascunhos semanais porque o editor já aceita várias semanas.
2. **Calendário central com publicação programada.** Facilitaria as notificações, mas exigiria decidir quem pode atualizar links, como reagir a conflitos e quando publicar alterações sem o personal. A agenda fica em uma entrega própria. Publicar continua exigindo confirmação.
3. **Aplicativos nativos desde o início.** Ampliariam integrações com relógios, com custo de distribuição e duas plataformas adicionais. A web atende à prescrição e ao portal. Avaliar a necessidade de um aplicativo complementar em F13.

### Regras comuns

- React e TypeScript no cliente, Node, Zod e SQLite no servidor. Novos dados operacionais de alto volume, credenciais e registros por dispositivo ficam fora do JSON do editor. Identificar conta e aluno na sessão autorizada, validar vínculo, papel e versão a cada gravação. Permitir só os campos necessários em cada resposta.
- Cada publicação preserva seu conteúdo. Rascunhos, avaliações e autorizações privadas ficam fora do link. Novos formatos devem ler as fichas da 1.0. Um cliente antigo que não compreenda a ordem da série precisa atualizar antes de registrar uma ficha avançada. Uma sessão iniciada mantém sua versão, inclusive na reconexão.
- Usar o idioma, as unidades e os componentes atuais. Testar estados vazio, carregando, inválido, sem permissão, conflito e recuperação. Teclado, foco, rótulos acessíveis, botões principais de 48 px e telas de 320 a 1440 px. Registrar métricas agregadas sem parâmetros de saúde, tokens ou texto das fichas.
- Toda exportação e exclusão deve acompanhar os novos registros, com retenção mínima e prazos definidos por finalidade antes do piloto. Revisar autorização para uso de dados sensíveis. Recursos opcionais devem poder ser desligados sem invalidar o treino já entregue.

## 1.1 · Prescrição

### F01 · Periodização automática de semanas e ciclos · alta

**Quem e onde.** O titular, no editor do aluno, abre **Opções de semana → Planejar ciclo** sobre a semana ativa. O diálogo identifica aluno e origem, mostra nome do ciclo, quantidade de semanas adicionais, incremento, recuperação e linhas elegíveis. Mostra a carga original e as cargas previstas por semana. É possível revisar treinos diferentes e excluir linhas individualmente. Cancelar e Esc descartam a prévia.

**Regras desta primeira entrega.** São decisões iniciais de produto, sujeitas à validação com profissionais.

- De 2 a 8 novas semanas, padrão 4. Nome de 1 a 48 caracteres, sem espaços nas extremidades. Passos semanais de 0%, 0,5%, 1%, 1,5%, 2% ou 2,5%. Começar em 0%. O personal decide a progressão. Recuperação final opcional com redução de 10%, 15% ou 20% da base. Esses valores são parâmetros de edição, sem recomendação clínica.
- Na nova semana de posição i, de 1 até N, aplicar o fator 1 + i × passo à carga original. A recuperação substitui o último fator por 1 − redução. Usar centésimos de kg e arredondar para baixo, sem juros compostos. Para 40 kg, passo de 2,5% e quatro semanas com 10% de recuperação, mostrar 41, 42, 43 e 36 kg. Para 0% sem recuperação, clonar sem alterar cargas.
- Ajustar apenas exercícios do catálogo de força com equipamento, carga positiva, repetições numéricas ou faixa válida. Manter as demais prescrições, exercícios próprios, tempos, peso corporal e cargas vazias. Excluir de ajuste exercícios com sinal recente de desconforto ou dificuldade recorrente conforme [as regras de evolução](../../EVOLUCAO.md). Consultar os registros sincronizados do aluno na abertura. Impedir o planejamento se a atualização falhar, a sessão mudar ou a base estiver desatualizada. Orientar revisão de técnica e dos pesos disponíveis.
- Exigir ao menos um treino, sem blocos vazios ou linhas incompletas. Bloquear resultado fora de 0,01 a 9.999,99 kg e alteração percentual sem linhas selecionadas. Bloquear se a requisição projetada exceder o limite de 8 MiB da API. Mostrar o motivo e permitir corrigir. Conferir todas as semanas antes de aplicar.
- Adicionar ao fim da lista em uma única alteração reversível. Novos identificadores por semana, ficha e linha. Preservar ordem, títulos, séries, instruções, cadência e descanso. Registrar em cada semana a origem do planejamento com identificador comum, nome, posição, total e variação planejada em pontos-base. Mostrar a origem no editor após recarga. Edições posteriores são independentes. Duplicação comum inicia uma semana avulsa.
- Reusar o salvamento por revisão e o tratamento de conflito do editor. Um conflito não pode substituir dados do servidor. Nenhuma publicação automática. A equipe pode editar as semanas conforme suas permissões atuais. O nome interno do ciclo fica fora da ficha publicada e do PDF. Sem datas automáticas, inferência por IA ou alterações em registros anteriores.

**Aceite.** O personal cria e desfaz o lote, refaz, recarrega e edita uma semana sem alterar a base. Um link existente preserva versão, cargas e histórico. A publicação manual de uma cópia gera outro link. Registros antigos sem metadados são válidos. O servidor recusa posições repetidas e nome, incremento ou total incoerentes dentro do mesmo ciclo. Excluir uma semana pode deixar lacunas na numeração de origem. Testar vírgulas, casos extremos, desconforto e seleção parcial.

### F02 · Bi-set, tri-set, drop-set, circuitos e superséries · alta

O personal seleciona linhas consecutivas e escolhe técnica, voltas, transição e descanso entre voltas. Bi-set e supersérie combinam duas linhas, tri-set combina três, circuito combina de 2 a 12. As duas técnicas de par têm nomes distintos e a mesma ordem de execução. Drop-set divide cada série de uma linha em uma etapa inicial e de 1 a 3 reduções, com cargas decrescentes e repetições explícitas. Sem grupos sobrepostos. Exigir o mesmo número de séries em todas as linhas e usá-lo como número de voltas. Se divergirem, indicar as linhas e pedir ajuste explícito antes de agrupar. Alterar voltas muda as séries de todo o grupo após confirmação. Ao mover ou excluir parte de um grupo, exigir desfazer o vínculo ou agir no grupo todo.

Um compilador único transforma a publicação em passos ordenados, com linha, série, volta, etapa e pausa. Cliente, API, prévia, PDF, cronômetro, evolução e importação de modelos usam o mesmo contrato. Conservar o formato linear para blocos antigos. Limitar o total ao teto da API. Validar prefixos em interrupções, avançar sem pausa no último passo e somar cada etapa efetivamente realizada uma vez. Suspender a progressão automática de cargas em técnicas sem histórico comparável.

**Aceite.** Duas voltas de A+B produzem A1, B1, A2, B2. Há pausa de volta apenas após B1. Desfazer, recarregar offline e reenviar não duplicam séries. A API recusa ordem trocada e etapas inventadas. Um modelo duplicado remapeia as linhas e o PDF identifica voltas e pausas.

## 1.2 · Experiência do aluno

### F03 · Substituição durante o treino · alta

Antes da publicação, o personal permite alternativas por linha e define carga, repetições e equipamento para cada opção. A lista permitida é congelada na versão publicada. O aluno pode trocar antes da primeira série da linha, ver a demonstração e voltar ao original. Linhas agrupadas ficam indisponíveis na primeira entrega. Sem alternativa aprovada, orientar contato com o personal. Relato de dor mantém a opção de interromper.

**Aceite.** Pré-carregar mídia do conjunto autorizado. Persistir a escolha local e enviar o identificador da alternativa. Conferir o vínculo na API, atribuir histórico e volume ao movimento executado, preservar o prescrito e mostrar a troca ao personal. Testar opção de outro aluno, versão incorreta, ausência de cache, repetição de envio e revogação.

### F04 · Portal individual do aluno · alta

O titular cadastra o e-mail do aluno para o portal e pode revogar o convite. O aluno comprova o endereço por código enviado ao e-mail. Em outro aparelho ou após expirar a sessão, um novo código reabre o vínculo ativo. Uma troca de endereço pelo titular encerra as sessões e exige novo convite. Primeiro acesso por convite descartável de curta duração e verificação no e-mail confirmado do aluno. A sessão do portal dá acesso somente às fichas publicadas desse vínculo, próximas atividades e evolução consolidada por dia. Link individual permanece válido e isolado. O portal mostra a meta geral do personal, mantendo separada a meta local de cada ficha. Estados sem e-mail verificado e convite expirado orientam a reemissão. Nenhum acesso por busca de nomes ou telefone.

**Aceite.** Três links ativos formam uma biblioteca. Dois treinos em uma data contam um dia ativo. Revogar um link o remove do portal na próxima sincronização. Revogar o portal encerra suas sessões e preserva links individuais. Não expor anamnese, relatórios privados, finanças ou outros alunos. Limpar cache por vínculo e explicar a limitação de cópias offline.

## 1.3 · Conteúdo e personalização

### F05 · Biblioteca de pelo menos 600 exercícios · alta

Partir de 270 movimentos, 124 vídeos e 146 pares de fotos. Acrescentar pelo menos 330 movimentos distintos em três lotes com metas acumuladas de 380, 490 e 600. Priorizar lacunas de busca por equipamento e modalidade. Cada entrada exige identificador estável, nome e sinônimos em português, grupo muscular, categoria, equipamento, orientação, erro comum, autoria, licença e demonstração verificada. Planejar alternativas por família. Reservar revisão humana da execução e dos direitos de uso antes de publicar cada lote.

**Aceite.** Atingir pelo menos 600 exercícios completos e distintos, com pelo menos 400 vídeos distintos e demonstração visual em 100% do catálogo. Cada exercício tem vídeo curto mudo com miniatura ou duas fotos distintas. Trocar o par de fotos por um vídeo mantém o ID e aumenta apenas o total de vídeos. Divulgar separadamente os totais de vídeos e exercícios. Verificar formato, créditos, busca, importação e cache só da ficha. Preservar referências e mídias das publicações existentes.

O [plano da biblioteca](../plans/2026-12-27-biblioteca-600.md) prioriza cardio, mobilidade, funcional, alongamento e pliometria. Os pisos de vídeo por lote são 216, 308 e 400.

### F06 · Adaptação assistida por restrições · média

O personal cadastra restrições estruturadas revisáveis, com validade opcional e exclusões explícitas por exercício, equipamento ou movimento. Ao gerar ou revisar uma ficha, mostrar incompatibilidades e alternativas justificadas. Aplicar exclusões na busca assistida, no rascunho por IA e nas substituições autorizadas. Resolver conflitos antes de publicar. Ao ativar uma exclusão, suspender no servidor as fichas incompatíveis, incluindo alternativas, até revisão e republicação. O player interrompe a execução na próxima consulta online e orienta contato. Manter o progresso anterior à suspensão para envio do registro parcial, sem sugerir progressão. Alertar o personal para avisar o aluno diretamente, pois uma cópia offline pode continuar aberta. Não inferir diagnóstico ou tratamento a partir de anamnese, fotos ou texto livre.

**Aceite.** Uma exclusão prevalece sobre o pedido em texto ou voz. Se não houver movimento compatível, pedir revisão. Testar restrição expirada, importação, duplicação e edição concorrente. Guardar informações sensíveis com proteção equivalente às avaliações. O link não revela a causa da restrição.

## 1.4 · Agenda, comunicação e importação

### F07 · Agenda de aulas · média

O personal cria, edita, remarca ou cancela sessões individuais e séries semanais com data final. Gravar instante UTC e fuso IANA do compromisso. Detectar sobreposição por professor e aluno na transação. Alterar uma ocorrência ou as futuras preservando o passado. Mostrar confirmação, presença, falta ou cancelamento. O portal só exibe compromissos do vínculo. Presença na agenda não cria treino concluído.

**Aceite.** Reservas concorrentes para o mesmo horário geram um único agendamento. Horários adjacentes são válidos. Cancelar uma ocorrência mantém as demais e invalida lembretes pendentes. Testar fusos, troca de professor e revogação da equipe.

### F08 · Notificações push e lembretes · média

Criar preferências por canal, tipo de evento, vínculo, fuso e faixa de silêncio. Começar com avisos internos e Web Push opcional para aula e vencimento. Pedir permissão após ação do usuário. Processar uma fila durável com chave por evento, revisão, destinatário, dispositivo e instante. Limitar tentativas e retirar inscrições expiradas. Conteúdo de tela bloqueada genérico. Manter o WhatsApp manual até decisão separada de provedor e consentimento.

**Aceite.** A recusa de permissão mantém a agenda utilizável. Remarcar, cancelar, revogar ou sair impede despachos obsoletos. Repetir o processamento não gera dois avisos no cliente. Testar relógio simulado, silêncio, falha transitória e dispositivo sem suporte. Homologar em navegadores reais antes de ativar por padrão.

### F09 · OCR de fichas digitalizadas · média

Detectar PDF com páginas sem texto útil no importador. Oferecer leitura local em português por página, em worker, com progresso e cancelamento. Preservar a extração de texto nativo em documentos mistos. Respeitar os limites atuais de tamanho, páginas e linhas, com teto de pixels e consumo de memória por página. Identificar origem e incertezas de nomes, unidades, decimais e colunas na tela de revisão.

**Aceite.** Um conjunto de PDFs fictícios contém página escaneada, nativa, inclinada e ilegível. Uma página nunca entra duas vezes. Baixa confiança exige revisão explícita. Cancelar libera recursos e preserva os rascunhos. O arquivo fica no aparelho. Sem publicação automática.

## 1.5 · Operação comercial

### F10 · Pagamentos e assinaturas recorrentes · média

Separar a assinatura do PersonalMax da cobrança dos alunos pelo profissional. Primeiro integrar assinatura do produto em ambiente de testes com página hospedada pelo provedor, renovação, falha, cancelamento e retorno ao Essencial. Depois oferecer ao profissional vincular sua própria conta no provedor, com recebimento direto e conciliação de cobranças. Manter o Pix e a baixa manual. Sem carteira interna, armazenamento de cartão ou cobrança por adesão ao piloto.

**Aceite.** Usar o SDK oficial para autenticar eventos. Conferir conta, moeda, valor, assinatura, identificador e ordem do evento. Reentregas, falha, estorno e eventos antigos não duplicam baixas. O retorno do navegador não confirma pagamento. O downgrade preserva os treinos publicados. Definir provedor, preços, regras de carência e cancelamento com o negócio antes de ativar cobrança real.

### F11 · Domínio próprio · baixa

O titular registra um subdomínio e comprova controle por TXT com desafio temporário. Validar domínio único, vínculo, destino e TLS antes da ativação. Aceitar apenas hosts cadastrados. Isolar os cookies de administração do domínio de entrega. Monitorar expiração e remoção de DNS. Manter link original e nome curto como alternativa.

**Aceite.** Domínio já atribuído, desafio expirado e TLS inválido impedem ativação. Revogar o domínio encerra o atendimento por aquele host. PDF, offline e links canônicos continuam disponíveis no endereço oficial. Ensaiar com DNS e emissor simulados.

## 2.0 · Integrações opcionais

### F12 · Plano alimentar integrado · baixa

Disponibilizar no portal uma área separada de planos fornecidos por profissional habilitado, com autorização específica, autoria, vigência, versões e revogação. Criar papel específico para o profissional habilitado com credencial verificada e vínculo autorizado pelo aluno. Só esse profissional pode enviar e substituir o documento e pode retirar a própria versão. O aluno pode revogar o vínculo a qualquer momento. O personal não adquire permissão de autoria ou acesso pelo papel atual. Começar com PDF privado, limitado e verificado, entregue apenas em sessão autenticada. Acesso mínimo e trilha de acesso. Sem geração automática de dieta ou exposição em links públicos de exercícios.

**Aceite.** Somente o aluno vinculado acessa a versão vigente. Uma substituição preserva a autoria e invalida a consulta à anterior pelo portal. Testar retirada de autorização, exportação, exclusão e ausência de cache público. Validar os requisitos profissionais e de privacidade antes do piloto.

### F13 · Smartwatches · baixa

Prototipar leitura unidirecional de sessões com um único fornecedor inicialmente. Selecionar plataforma após verificar aparelhos do piloto, documentação, autorização e custos. Preferir integração web oficial quando disponível. Se o fornecedor exigir acesso nativo, orçar aplicativo complementar separadamente. Pedir permissão por origem. Importar apenas identificador, início, duração e modalidade no primeiro ciclo.

**Aceite.** O aluno confirma sugestões de conciliação com sessões do PersonalMax. Deduplicar por vínculo, provedor e identificador externo. Uma atividade importada não inventa séries, recordes ou cargas. Testar sincronização repetida, fuso, perda de autorização, desvinculação, exportação e exclusão com dados sintéticos.
