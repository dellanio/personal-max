# Técnicas de intensidade

[Editor com dois grupos](exemplos/treino-tecnicas.png) · [Configuração no celular](exemplos/tecnicas-390.png) · [Execução offline](exemplos/execucao-tecnica.png)

## Montar a ficha

1. Em **Treinos**, confira o aluno e a semana. Coloque os exercícios na ordem em que serão realizados. Para agrupá-los, use o mesmo número de séries em linhas consecutivas.
2. Clique em **Técnicas de intensidade** ao lado de **Adicionar exercício**. Para começar em uma linha específica, abra o menu do exercício e escolha **Aplicar técnica**.
3. Escolha a técnica e o primeiro exercício. Confira as linhas que aparecem na sequência. Cada linha pode pertencer a uma única técnica.

| Técnica | Seleção | Execução |
| --- | --- | --- |
| Bi-set | 2 exercícios | A e B em cada volta |
| Supersérie | 2 exercícios | A e B em cada volta, com o rótulo escolhido pelo personal |
| Tri-set | 3 exercícios | A, B e C em cada volta |
| Circuito | 2 a 12 exercícios | Todas as linhas selecionadas em ordem, repetidas a cada volta |
| Drop-set | 1 exercício | Carga inicial e 1 a 3 reduções por série. Informe de 1 a 999 repetições por etapa e cargas positivas estritamente decrescentes em kg |

4. Ajuste a **Transição** entre exercícios ou etapas e o **Descanso** depois de cada volta ou série. Os campos aceitam de 0 a 3.600 segundos. Zero indica passagem imediata. O cronômetro encerra junto com a última etapa da ficha.
5. O número de voltas vem das séries. Se alterar esse valor, confirme a mudança em todas as linhas. Toque em **Aplicar técnica** e aguarde **Alterações salvas**.
6. Use **Visualizar** para simular a sessão e **Baixar PDF** para conferir as pausas e reduções. **Publicar treino** atualiza o link depois da confirmação.

Toque na faixa com o nome da técnica para editar os valores. Antes de mover, duplicar ou remover uma linha vinculada, escolha **Desfazer vínculo**. Os exercícios, as séries e as cargas iniciais permanecem na ficha. Para copiar o grupo inteiro, duplique o treino ou salve um modelo. O [planejador de ciclos](PERIODIZACAO.md) também conserva os grupos e mantém suas cargas.

## Conferir a ordem e o volume

Um bi-set no fim da ficha com duas voltas, 5 segundos de transição e 60 segundos de descanso produz a sequência abaixo.

| Passo | Volta | Exercício | Pausa seguinte |
| --- | ---: | --- | ---: |
| 1 | 1 | A | 5 s |
| 2 | 1 | B | 60 s |
| 3 | 2 | A | 5 s |
| 4 | 2 | B | Fim |

Se ainda houver um exercício depois de B, o descanso de 60 segundos também ocorre após B da segunda volta.

No drop-set, toque em **Concluir etapa** a cada mudança de carga. Um ajuste de carga no celular acompanha apenas aquela etapa nas séries seguintes. Duas séries completas de 10 repetições com 40 kg, 8 com 32,5 kg e 6 com 20 kg totalizam 1.560 kg·rep. A [evolução](EVOLUCAO.md) calcula o volume com as cargas e repetições realizadas. Um registro retroativo conta para frequência. Uma interrupção por desconforto envia o relato ao personal e fica fora da frequência e do volume.

## Atualização e uso sem rede

Abra o link com internet após a atualização para receber a nova ficha. Se o aluno já iniciou a sessão, ele termina a versão que estava aberta. A próxima sessão usa a nova publicação. Antes de encerrar o navegador, aguarde a sincronização quando possível. Se estiver sem sinal, reabra no mesmo navegador e aparelho ao recuperar a conexão. Apagar os dados do site antes de sincronizar pode excluir registros pendentes.

As fichas lineares continuam compatíveis com a versão 1.0. A API exige `executor=2` nas leituras e nos envios de fichas com técnicas, incluindo a fila offline. O servidor valida linha, série, volta e etapa pela versão publicada, aceita interrupção apenas na sequência inicial com relato de desconforto e ignora reenvios do mesmo registro. A ficha comporta 120 linhas e até 11.880 etapas após expandir as voltas e reduções.
