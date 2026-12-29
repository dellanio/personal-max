# Roteiro de campo do PersonalMax 2.0

[Roteiro de execução](../superpowers/plans/2026-12-29-homologacao-piloto.md) · [Planilha em branco](../superpowers/plans/2026-12-29-homologacao-piloto.xlsx) · [Ficha de evidência](REGISTRO.md) · [Ficha de oito exercícios](../VALIDACAO.md#ficha-de-refer%C3%AAncia)

## Preparação da equipe

Só faça convites após a decisão de abertura registrada pelo titular para aquela instalação. Combine quem conduz, quem observa, quem resolve incidentes e quem recebe pedidos de retirada. Faça uma passagem interna completa com dados fictícios. Descarte os tempos do ensaio.

1. Prepare uma cópia privada da planilha fora do repositório. Reserve de 8 a 12 vagas para profissionais que usam planilhas, aplicativos ou trabalham em estúdios. Alterne a ferramenta inicial dentro de cada perfil, sempre que possível. Registre a ordem de fato usada.
2. Abra uma área de testes vazia na ferramenta habitual e a tela **Minha conta → Planos e uso → Visão geral → Fazer teste** no PersonalMax. Entregue a mesma ficha de referência nas duas etapas. A destinatária é **Ana Carvalho** e as cargas ficam em branco.
3. Para testar a conexão, prepare outro cenário com uma ficha fictícia já publicada em uma conta de teste. Use um aparelho de entrada e um link privado de teste. A simulação cronometrada não cria um link.
4. Informe o objetivo da sessão, o que será registrado, quem terá acesso, o prazo de descarte e o canal de retirada. Confirme em separado a participação e a permissão para registrar resultados. Use a versão aprovada do [aviso preparado na frente B03](AVISO.md). Entregue ao participante uma referência privada para que ele possa pedir a retirada mais tarde. Evite gravações. Deixe a pesquisa e o envio do resultado a critério do profissional.

## Como conduzir

> Queremos entender o trabalho de montar e conferir uma ficha. Você pode parar a qualquer momento. Use apenas os exemplos fornecidos. Não precisa fazer os movimentos, enviar mensagens ou comprar nada. Como você preparou sua última ficha e qual parte levou mais tempo?

Deixe o profissional realizar as tarefas sem indicar onde clicar. Observe buscas repetidas, hesitação, correções e ajuda solicitada. Registre os motivos sem detalhes que identifiquem pessoas. Uma interrupção conta como tal. Não substitua o tempo perdido por zero.

| Momento | Instrução à pessoa | O que conferir |
| --- | --- | --- |
| Ferramenta habitual | “Monte a ficha a partir de uma tela vazia. Confira a destinatária e pare antes do envio.” | Cronometre da montagem até a confirmação. Anote minutos e segundos. Sem uma área de teste segura, deixe o tempo em branco. |
| PersonalMax | “Inicie o teste. Monte a mesma ficha, simule a publicação e confirme o nome completo.” | O relógio termina com a confirmação correta. Observe tentativas espontâneas de escolher outra pessoa. Não provoque um erro durante a medição. |
| Primeira série | “Na simulação, inicie o treino e marque a primeira série como concluída.” | O segundo tempo começa na confirmação. Não some o ensaio de abertura pela rede. |
| Resultado | “Confira os tempos. Se quiser, informe o tempo habitual e a principal dificuldade.” | Se começar pelo PersonalMax, preserve a aba durante a outra medição. Se houver comparação, digite o tempo em `mm:ss`. Baixe o CSV de montagem só com autorização e confira as unidades. **Sair sem enviar** continua disponível. |
| Reconexão | “Abra a outra ficha com internet. Marque uma série, ative o modo avião, reabra no mesmo navegador, termine a simulação e volte à rede.” | Confira séries, alternativa executada e uma única sessão no histórico. Se ainda estiver sincronizando, marque **Pendente**. Investigue antes de declarar perda. |

**Quando parar.** Se houver uma entrega indevida, acesso de outra pessoa, perda confirmada, duplicação ou uso sem autorização, interrompa o cenário e siga a [ficha de incidente](REGISTRO.md#incidente-e-retorno). Uma tentativa incorreta corrigida no simulador entra apenas na contagem de erros. Se uma ficha for suspensa, avise diretamente quem tem a cópia offline.

## Registro privado

Edite as células amarelas. As azuis são calculadas. Guarde somente um código opaco na coluna de evidência. Use fichas privadas para detalhes e mantenha contatos separados. A cada mudança de versão ou ambiente, abra uma nova cópia. Preserve o vínculo com o ensaio anterior enquanto durar o prazo autorizado.

### Decisões

Em `E9:G12` e `E14:G21`, preencha parecer, data e código da ficha. **Conforme** com data válida e referência não vazia aparece como **Registrado**. Confira manualmente a existência e o escopo da evidência. Uma frente parcialmente ensaiada continua **Em teste**. Marque **Repetir** quando a correção exigir novo ensaio e **Bloqueado** se faltar uma condição obrigatória. Os contadores separam a base das oito frentes opcionais. A decisão do titular fica na ficha.

### Campo

Use uma única vaga de P01 a P12 por pessoa. Nenhuma linha deve identificar alguém. Registre só quem autorizou a anotação local.

| Local | Preenchimento |
| --- | --- |
| `B9:D20` | Escolha **Sim**, a primeira ferramenta usada e **Concluído** ou **Interrompido**. Em uma interrupção, mantenha E a I vazias. |
| `E9:I20` | Abra `teste-personalmax.csv` em UTF-8 com ponto e vírgula como separador. Cole **apenas os valores da segunda linha**, em uma única linha da planilha. Confira montagem em ms, primeira série em ms, habitual em s, erro e dificuldade. Preserve campos vazios. O CSV de atividade por aluno contém dados pessoais e tem outro formato. |
| `J9:J20` | Escolha **Uma sessão**, **Pendente**, **Perda**, **Duplicação** ou **Sem teste**. Atualize as pendências depois de conferir o histórico. |
| `K9:O20` | Confira o status. **Conferir** exige rever a origem, a ordem e os limites dos tempos. **Limpar** exige apagar B a J. Só **Incluído** entra nos cálculos de tempo. |
| Linhas 4 e 5, 22 a 27 | Leia os totais, as medianas, os casos com erro, as dificuldades e a retomada dos testes válidos. Confira incidentes também nas tentativas interrompidas. |

Para um novo resultado da mesma pessoa, substitua a linha anterior conforme o aviso de coleta. Para retirada, apague **o conteúdo** de B a J, confira a atualização dos totais e trate os arquivos, notas e cópias conforme o prazo acordado. Apagar o resultado no aplicativo não recolhe arquivos baixados.

### Aparelhos

Preencha `A9:I14` e `K9:K14` com data, perfil genérico, navegador, rede, cinco aberturas em ms inteiros positivos e evidência. Reinicie o contexto entre medições. Cronometre da navegação até o botão **Iniciar treino** disponível. Compare as condições com o [ensaio emulado](../VALIDACAO.md#ensaio-reproduz%C3%ADvel-de-abertura). A mediana física fica em J. Registre travamentos ou aberturas incompletas na ficha e evite trocar esses casos por medições melhores. O método e o aparelho podem explicar diferenças.

Para manter as condições comparáveis em cada perfil físico, siga esta ordem depois de liberar a instalação de teste para o escopo necessário.

1. Use um aparelho autorizado. Anote o perfil genérico, o sistema, o navegador e a rede. Evite números de série e identificadores de rede. Escolha um método de cronometragem e registre a precisão.
2. Abra um perfil de teste novo ou encerre todas as janelas privadas do ensaio antes de começar outro contexto. Não apague os dados de navegação pessoais. Confira que o perfil ainda não guardou essa ficha e que inicia com rede.
3. Cronometre da navegação até **Iniciar treino** ficar visível e disponível. Use apenas o link de teste e confira os oito exercícios. Não guarde endereços, cabeçalhos ou capturas da sessão. Registre a leitura em ms, na ordem observada.
4. Repita até completar cinco tentativas no perfil. Se uma delas falhar, deixe a leitura correspondente em branco e anote o impedimento na ficha. Uma nova rodada deve manter a referência à anterior.
5. Em outro ensaio, mantenha o contexto no mesmo navegador durante o ciclo offline. Após a primeira abertura com rede, inicie o treino sem rede e conclua a primeira linha. Na linha seguinte, escolha a alternativa antes de concluir a primeira série dessa linha. Feche e reabra a página, termine o treino e reconecte. Confira no portal a alternativa e uma só sessão antes de limpar o perfil.

Use as linhas 18 a 25 para retomada, avisos e OCR. Registre zero avisos quando confirmar silêncio. Deixe em branco o que não mediu. Para OCR, registre tempo em segundos, pico em MB e método na ficha. Se precisar de mais linhas, use a aba **Aparelhos** de outra cópia vazia, com um novo código de evidência. Mantenha uma única consolidação de participantes.

## Fechamento da conversa e retorno

- “Em que momento foi mais difícil localizar um exercício ou conferir o nome?”
- “O que esperava encontrar quando voltou a ter internet?”
- “Qual relatório substituiria uma tarefa da sua rotina? Como decide se vale pagar por essa função?”

Proponha um retorno no sétimo dia e no fim dos 30 dias de cada [ciclo gratuito](../PILOTO.md). Pergunte quais relatórios foram usados e qual tarefa foi poupada. Distinga relato, solicitação de renovação e renovação decidida. Respeite a escolha de não ativar o plano ou de não responder.

Na [síntese da rodada](REGISTRO.md#s%C3%ADntese-da-rodada), indique quantas pessoas concluíram, quantas interromperam, quantas forneceram tempos pareados e quais limitações surgiram. Explique como a ordem das ferramentas, a ajuda, os aparelhos usados e a autoseleção podem ter afetado o resultado. O [painel](../VALIDACAO.md#dados-e-interpreta%C3%A7%C3%A3o) usa o último envio por conta no período de 7, 30 ou 90 dias. O servidor guarda o resultado compartilhado por até 90 dias de calendário no horário de Brasília. O prazo da cópia local é o combinado no aviso. Não some as contagens do painel às da planilha nem divulgue recortes identificáveis.
