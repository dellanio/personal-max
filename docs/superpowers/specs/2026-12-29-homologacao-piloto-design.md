# PersonalMax 2.0 · Especificação da homologação e do piloto

**Decisão a preparar** · Em que condições o titular pode iniciar uma rodada com profissionais, que partes do produto entram nela e o que precisa mudar antes de ampliar o uso?

[Plano de execução](../plans/2026-12-29-homologacao-piloto.md) · [Roteiro da equipe](../../piloto/ROTEIRO.md) · [Condições de homologação](../../HOMOLOGACAO.md)

## Escopo da rodada

A referência é a versão [2.0.0 de 29/12/2026](https://github.com/dellanio/personal-max/commit/79e3326a5e1289deb7012614b3f97458a24c562c). A equipe verifica o percurso do personal e do aluno com fichas fictícias, incluindo a volta da conexão. A pesquisa investiga onde a montagem demora, se o destino é conferido e que trabalho os relatórios podem poupar. A próxima versão depende do que a equipe observar.

A rodada preserva a versão do aplicativo. Ficam fora dela a abertura pública, a cobrança real, o tratamento de prontuários, a incorporação de um fabricante e a liberação de ativos. Os profissionais podem testar a interface sem fazer esforço físico. O plano e os modelos em branco podem ser públicos. As cópias preenchidas têm acesso restrito.

## Restrições globais

- Usar Node.js 24, Git com histórico desde a 1.1, modelos do Git LFS, Chromium, FFmpeg, FFprobe e OpenSSL em uma cópia isolada.
- Usar somente dados fictícios de alunos. Manter identidades, chaves, PDFs, links privados, respostas individuais e evidências preenchidas fora do Git e da memória compartilhada.
- Preservar 270 exercícios, 124 vídeos e zero lotes aprovados na seleção inicial. Manter F05 e TalkToFit em revisão independente.
- Convidar de 8 a 12 profissionais após a decisão de abertura. Usar a mesma ficha de oito exercícios, sem carga, em ambas as ferramentas.
- Manter independentes a participação na entrevista, o registro local, a pesquisa de uso e o compartilhamento do teste no aplicativo.
- Exibir medianas a partir de três resultados válidos. Comparar ferramentas somente a partir de três pares válidos.
- Medir cinco aberturas em contextos novos. A referência emulada é mediana de até 2.000 ms. Separar os ensaios em aparelhos reais.
- Tratar cada decisão como específica da versão, configuração, ambiente e escopo examinados. Nenhum resultado automático autoriza publicação.

## Quem decide e com que evidência

| Frente | Responsável pela verificação | Condição de saída |
| --- | --- | --- |
| B01 · Pacote | Engenharia | Commit identificado, testes locais, seleção de produção, atualização direta e por etapas e medição de abertura registradas. |
| B02 · Operação | Operação | Origem HTTPS oficial, isolamento do proxy, correio, monitoramento, suporte e recuperação ensaiados na instalação destinada ao piloto. |
| B03 · Proteção dos participantes | Titular, privacidade e direitos | Uso das mídias da seleção inicial conferido. Aviso, base legal, canais de retirada, responsável e prazo de descarte definidos. Exportação e exclusão ensaiadas. |
| B04 · Caminho principal | Produto e profissional revisor | Destinatário, alternativa autorizada, histórico, suspensão, agenda, isolamento do portal e retomada offline verificados com dados fictícios. |

O titular registra a abertura **depois** de receber os quatro pareceres da base e verificar incidentes em aberto. Um resultado inconclusivo exige nova verificação. O parecer de uma frente opcional afeta só o seu escopo, salvo quando a falha atinge o fluxo principal. A entrada na rodada é uma decisão distinta da expansão comercial.

Para cada frente, vincular o resultado a uma [ficha de evidência](../../piloto/REGISTRO.md) com código opaco, data, responsável, versão, ambiente, cenário negativo, observação, decisão e ação de retorno. Um registro sem data ou evidência fica incompleto. Se mudar a configuração relevante, abrir uma nova ficha ligada à anterior e repetir os cenários afetados.

## Oito decisões independentes

| Código | O que precisa ser demonstrado | Alternativa enquanto estiver pendente |
| --- | --- | --- |
| H01 · F05 | Execução e direitos de cada uma das 390 demonstrações, nas assinaturas atuais. A fila tem três lotes consecutivos de 130. | Usar o catálogo inicial. Não aplicar pareceres durante a rodada. |
| H02 · TalkToFit | Procedência, licença e execução de cada um dos 414 exercícios interativos nos dois modelos. A inclusão ainda exige autorização e mudança explícita na seleção de produção. | Manter os recursos interativos fora do pacote entregue. |
| H03 · Web Push | Permissão por aparelho, janelas de entrega, silêncio, deduplicação e interrupção após cancelamento, saída ou revogação. | Usar avisos internos com consentimento. |
| H04 · OCR | Conferência por linha, privacidade, qualidade e recuperação no aparelho de entrada com PDFs autorizados. | Usar entrada manual ou texto nativo revisado. |
| H05 · Stripe | Contrato e condições examinados pelo titular. Conciliação verificada no ambiente de testes do provedor, com contas separadas e sem movimentar dinheiro. | Usar o ciclo gratuito e lançamentos fictícios manuais. |
| H06 · Domínio | Controle, roteamento, isolamento e revogação de um subdomínio de teste autorizado. | Compartilhar só pela origem oficial em ambiente controlado. |
| H07 · Alimentação | Registro profissional e atribuições verificados, autorização específica, ClamAV local operacional, confidencialidade e retirada do PDF demonstradas. | Manter o módulo desativado. |
| H08 · Relógio | Aparelhos utilizados, custo, API oficial, permissões e revogação avaliados pelo titular. Uma conexão real exigirá um adaptador examinado à parte. | Desativar a origem ou usar somente o simulador identificado em laboratório. |

A fila interna contém 1.014 exercícios. F05 reúne 330 novos e 60 mudanças em IDs anteriores, com 276 vídeos adicionais. Seus 600 exercícios e 400 vídeos incluem a base inicial. Os 414 do TalkToFit ficam em inventário separado. O piloto de 12 vídeos do primeiro lote é uma amostra para revisão profissional. Não faz parte da amostra de entrevistados.

## Medições e interpretação

A unidade de comparação é um profissional, com uma única linha vigente na cópia privada da planilha. O identificador da vaga não deve revelar sua identidade. As tentativas interrompidas ficam separadas dos resultados completos. Uma entrevista sem permissão de registro não gera uma linha. Uma retirada exige localizar e retirar as cópias correspondentes conforme o aviso combinado.

O contrato de [FieldResult](../../../src/fieldModel.ts) e a [agregação do servidor](../../../server/field.ts) determinam as unidades. A planilha aceita as cinco colunas do CSV de montagem na ordem original. A marcação de destinatário incorreto significa tentativa corrigida na simulação. Entregar efetivamente ao destinatário errado é incidente.

| Indicador | Regra de cálculo | Leitura |
| --- | --- | --- |
| Montagem | Mediana de `assemblyMs` até confirmar Ana Carvalho. | Menor tempo pode indicar menos trabalho. Conferir erros e ajuda recebida. |
| Primeira série | Mediana de `firstSetMs` da confirmação até concluir a série simulada. | O tempo de abrir um link por rede é medido à parte. |
| Diferença pareada | Calcular `baselineSeconds × 1000 − assemblyMs` por participante com ambos os tempos e só então obter a mediana. | Positiva indica economia. Zero é empate. Sem tempo habitual, a pessoa continua nas métricas internas. |
| Destinatário e dificuldades | Contar resultados com tentativa incorreta e respostas das cinco categorias do teste. | Uma dificuldade em branco difere de “Nenhuma dificuldade”. |
| Continuidade | Contar retomadas observadas e conferir cada histórico. | Deve existir uma única sessão com as séries e a opção executada após reconectar. |
| Interesse | Confrontar entrevistas, uso dos relatórios e pedidos de renovação ao fim do ciclo gratuito de 30 dias. | Intenção de pagamento e pedidos de teste não demonstram receita. |

Os tempos de montagem e primeira série aceitam inteiros de 1 a 7.200.000 ms. O habitual é opcional, de 1 a 7.200 s. Em amostras pares, arredondar o ponto médio em milissegundos como `Math.round` no servidor. Informar o tamanho de cada amostra e casos incompletos. O painel usa o último resultado compartilhado por conta no período. Uma medição local autorizada não implica envio ao painel.

## Interrupção, retorno e decisão

Interromper a frente afetada diante de acesso indevido, entrega errada, cobrança divergente, uso sem permissão, perda de série ou duplicação confirmada. Conter o incidente, avisar o responsável, preservar evidência mínima e repetir o teste após a correção. Se houver risco compartilhado, pausar toda a rodada. Uma cópia offline pode persistir até a reconexão. A equipe precisa avisar diretamente quem tiver recebido a ficha.

Na revisão final, escolher **ampliar o escopo validado**, **corrigir e repetir** ou **interromper**. Registrar as condições, limitações, responsáveis e próxima verificação. Como critério proposto, só recomendar ampliação quando os quatro pareceres ainda valerem, a equipe tiver confirmado a continuidade do treino e houver evidência de benefício em uma tarefa concreta sem incidentes críticos em aberto. Diante de um problema reproduzível ou de uma amostra insuficiente, delimitar a correção ou a nova medição. Diante de risco sem contenção, interromper. Nenhuma decisão altera automaticamente o catálogo, os planos, as credenciais ou o ambiente.
