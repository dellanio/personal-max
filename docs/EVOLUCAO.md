# Evolução e acompanhamento inteligente

[Visão do personal](exemplos/evolucao-personal.png) · [Visão do aluno](exemplos/evolucao-aluno.png) · [Registro de esforço](exemplos/esforco.png)

## Registrar um treino

1. Abra o link da ficha e toque em **Iniciar treino**. Confira a carga em kg e ajuste **Reps feitas** antes de concluir a série. Uma meta numérica simples já vem preenchida. Se a meta for uma faixa, digite quantas repetições fez. Para exercícios por tempo, o campo fica oculto.
2. Se quiser, informe o esforço percebido (RPE) de 1, muito leve, a 10, máximo. A dificuldade pode ser **Fácil**, **Adequada** ou **Difícil**. Use **Desfazer última série** para corrigir o último registro enquanto o treino estiver em andamento.
3. Ao sentir desconforto, marque **Senti desconforto**. Em caso de dor, interrompa o movimento e converse com o personal. Para encerrar, toque em **Interromper e registrar relato** e confirme. O profissional receberá as séries anteriores e o relato da série em curso. A sessão aparece como interrompida e fica fora da frequência, dos recordes e do volume.
4. Sem internet, mantenha a ficha no mesmo aparelho. Reabra o link com rede para sincronizar. O personal só vê o relato após o envio. Para situações urgentes, procure ajuda diretamente.
5. Na capa da ficha, abra **Minha evolução**. A meta inicial é de um dia por semana. O aluno pode ajustar esse valor de 1 a 7. A meta fica no navegador e vale para o link atual. Cada link mostra somente as sessões daquele treino.

## Acompanhar um aluno

No editor, clique em **Evolução** ou abra **Gestão → Evolução**. O painel reúne as fichas do aluno, mostra quantos alunos treinaram nos últimos sete dias e permite filtrar **Para revisar**. Selecione o aluno e abra um alerta para ir ao exercício correspondente. Expanda uma data no histórico para conferir séries e relatos. Para ajustar a prescrição, use **Abrir ficha**, edite e publique.

O personal define uma meta opcional de 1 a 7 dias para o aluno, considerando todas as fichas juntas. A meta do profissional e a meta local do aluno são independentes. Por exemplo, três dias de treino distribuídos entre os links A, B e C podem atender à meta geral mesmo que o aluno só veja um dia em cada link.

| Indicador | Leitura |
| --- | --- |
| Frequência | Dias distintos de segunda a domingo nas últimas oito semanas. O calendário também mostra semanas anteriores. Registros retroativos contam para a frequência. |
| Carga | Maior carga registrada por exercício em cada uma das últimas oito sessões concluídas série a série. Uma série marcada com zero repetições fica fora do recorde de carga. |
| Volume | Soma de carga em kg × repetições realizadas em cada série com os dois valores disponíveis. Por exemplo, 8 × 40 kg e 10 × 35 kg somam 670 kg·rep. Uma sessão com dados incompletos pode ter volume parcial. |
| Recordes e comparação | Os recordes consideram todo o histórico disponível. A variação compara os dois últimos pontos. Um traço indica ausência de dado. A semana atual ainda está em curso. |

Nas [técnicas de intensidade](TECNICAS.md), cada etapa com carga e repetições realizadas contribui uma vez para o volume da sessão concluída. A evolução preserva os alertas de desconforto e dificuldade. Sessões com técnicas naquele exercício ficam fora da estimativa de progressão e interrompem a sequência usada para indicar estabilidade.

As sessões da versão 0.9 conservam as cargas. Na atualização, o servidor identifica cada exercício pela versão publicada da ficha, mesmo se o personal editou a ficha depois. Repetições prescritas em registros antigos e lançamentos retroativos não viram repetições realizadas.

## Como o painel seleciona o que revisar

- **Frequência abaixo da meta** compara a meta atual do personal à última semana completa, quando já havia registro até a segunda-feira daquela semana.
- **Desconforto** sinaliza um relato em qualquer uma das três últimas sessões do exercício nos últimos 42 dias.
- **Dificuldade recorrente** aparece quando pelo menos duas dessas três sessões têm RPE de 9 ou 10 ou uma série marcada como difícil.
- **Carga e volume estáveis** exige quatro sessões recentes em dias distintos com a mesma carga máxima e o mesmo volume calculado, com repetições registradas em todas as séries. A estabilidade pode fazer parte do plano. Confira o objetivo do aluno antes de fazer ajustes.

## Progressão com IA

O painel do personal estima o esforço para uma carga até 2,5% maior, arredondada para baixo em centésimos de kg. A sugestão só aparece em exercícios de força com equipamento da biblioteca. Os cálculos rodam no navegador do personal e usam o histórico daquele aluno e exercício.

1. Desconforto recente ou dificuldade recorrente bloqueiam a sugestão. A última sessão precisa estar nos últimos 14 dias.
2. As duas últimas sessões precisam ter ocorrido em dias distintos, com a mesma carga em todas as séries, sem dificuldade alta, com RPE até 7 e a meta de repetições atingida. Para uma meta de 8 a 10, o limite usado é 10.
3. Nos últimos 56 dias, o modelo seleciona até uma sessão válida por dia, com carga uniforme positiva, repetições e RPE em todas as séries. Descarta relatos de desconforto. Compara a carga proposta, a média de repetições e o número de séries da sessão mais recente com esses registros.
4. A regressão usa os quatro vizinhos mais próximos com distância euclidiana relativa de até 0,35. Cada sessão contribui com seu maior RPE e peso inversamente proporcional a 0,05 mais a distância. Se faltarem quatro sessões comparáveis ou se o esforço médio ponderado ultrapassar 7, o painel explica o impedimento.

A estimativa depende da qualidade dos registros. Ela não detecta lesões nem garante que o próximo incremento seja adequado. Cabe ao profissional conferir técnica, restrições, equipamento disponível e planejamento. A ficha e o link permanecem inalterados até a edição e a publicação pelo personal.

## Privacidade e atualização

O link permite consultar o histórico de treinos concluídos, incluindo cargas e repetições. O servidor mantém relatos de esforço, dificuldade e desconforto cifrados com a chave das avaliações. O titular da conta pode consultá-los e incluí-los na [exportação dos dados](PRIVACIDADE.md). A API do link omite os relatos e as interrupções. Durante o treino e até o envio, os dados pendentes ficam no navegador do aluno. Evite aparelhos compartilhados.

Antes de atualizar a instalação, faça uma cópia consistente do banco, das mídias e da chave configurada em `ASSESSMENT_KEY_FILE` ou `data/assessments.key`. Preserve a chave separadamente em local seguro. A primeira inicialização da versão 1.0 associa os registros antigos aos exercícios das publicações correspondentes.
