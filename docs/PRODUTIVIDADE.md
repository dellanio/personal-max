# PersonalMax 0.3 · Montagem e avaliação física

Escolha o aluno e a semana no [editor](exemplos/desktop.png). Os três comandos estão abaixo do nome do aluno. No celular, os nomes abreviados são **Avaliação**, **Importar** e **Montar com IA**.

## Importar uma planilha

1. Clique em **Importar planilha ou PDF** e selecione o arquivo. Para experimentar, baixe o [modelo em Excel](../public/modelo-treinos.xlsx). Ele contém seis linhas fictícias divididas em dois treinos.
2. Selecione a aba e a linha com os títulos. Para dados sem título, escolha **Sem cabeçalho**. Confira a coluna correspondente a cada campo e ignore as colunas particulares. A coluna de exercícios é obrigatória.
3. Clique em **Revisar treinos**. Confira o nome do aluno, a semana, os nomes das fichas e cada linha. Exercícios com o mesmo nome são associados sem considerar acentos e maiúsculas. Quando a associação é incerta, escolha a sugestão, selecione outro item, cadastre o nome na biblioteca ou ignore a linha. O cadastro por planilha cria um exercício sem mídia, na categoria Outros.
4. Ajuste a carga e o descanso. Clique na cadência ou na observação para editar. O botão de menos ignora a linha e a seta a restaura. Confira qualquer texto livre que o aluno poderá ver ao publicar.
5. Use **Adicionar à semana**. Cada grupo gera uma nova ficha. É possível desfazer a operação no editor. A publicação continua manual e os links anteriores permanecem intactos. Repetir a mesma importação cria cópias.

[Veja a tela de revisão](exemplos/importacao.png).

| Campo | Tratamento |
| --- | --- |
| Treino | Agrupa pelo nome. Um campo vazio continua o grupo anterior. Sem coluna, usa o nome da aba. |
| Exercício | Selecione a coluna de nomes. A linha de origem fica visível para conferência. |
| Séries | De 1 a 99. O padrão é 3. Uma combinação como 3x10 é separada se o campo de repetições estiver vazio. |
| Repetições | Até 12 caracteres. Aceita faixas e tempo. O padrão é 12. |
| Carga (kg) | Opcional. Aceita 7,5 ou 7.50 e até duas casas decimais. |
| Descanso (s) | De 0 a 3.600 segundos. Aceita 01:30 e 1 min 30. O título pode indicar minutos. O padrão é 60 segundos. |
| Cadência e observações | Opcionais, com até 30 e 1.200 caracteres respectivamente. |

A leitura ocorre em um processo de trabalho do navegador. O arquivo original não é enviado. A confirmação salva os campos usados nas fichas e os exercícios cadastrados. A importação aceita XLSX, XLS binário, CSV e TSV. Use texto em UTF-8 ou Windows-1252 e separadores por ponto e vírgula, vírgula ou tabulação. No CSV com vírgula como separador, ponha cargas decimais com vírgula entre aspas.

Importe uma aba de cada vez. O limite é de 5 MB por arquivo, 20 abas, 500 linhas e 40 colunas por aba, 120 exercícios por treino. Abas ocultas são ignoradas. Arquivos protegidos, fórmulas e erros de célula podem interromper a leitura. Exporte somente valores da aba necessária em caso de dúvida. O [guia da versão 0.4](AVALIACOES-E-IMPORTACAO.md) cobre PDF, ditado, dobras cutâneas, fotos privadas e criptografia.

## Montar com IA

1. Abra **Montar com IA** e escreva, por exemplo, “Costas e bíceps com ênfase em remadas”. Evite nomes, informações clínicas e identificadores.
2. Confirme objetivo, nível e duração desejada. Deixe selecionados somente os equipamentos disponíveis. Especifique os exercícios a evitar no campo próprio. Os filtros estruturados prevalecem sobre preferências no texto.
3. Clique em **Gerar rascunho**. Confira a lista e a estimativa de duração. É possível trocar exercícios dentro das opções elegíveis, ajustar parâmetros e retirar linhas. **Outra sugestão** gera uma variação e descarta os ajustes feitos na prévia. Um catálogo restrito pode produzir a mesma lista ou uma sessão mais curta.
4. Adicione o rascunho e defina as cargas no editor. Confira os equipamentos de apoio necessários e a adequação individual antes de publicar.

[Configuração](exemplos/assistente.png) · [Revisão no celular](exemplos/sugestao-celular.png)

O [modelo MiniLM multilíngue](../models/minilm/README.md) compara o sentido do texto com as descrições dos exercícios da [biblioteca](BIBLIOTECA.md). O servidor calcula vetores de 384 dimensões e usa similaridade de cosseno. Regras adicionais filtram por objetivo, músculos, equipamentos, nível e exclusões. A seleção favorece variedade de movimentos. As séries, repetições e pausas usam regras explícitas. A estimativa aplica a mesma convenção do editor, 45 segundos por série mais descanso. O modelo roda em CPU na primeira solicitação e mantém em memória as representações do catálogo. Não há chamada externa, cobrança por uso, gravação do pedido no banco ou treinamento com dados de alunos.

Os objetivos **Cardio**, **Funcional**, **Core** e **Liberação** selecionam apenas movimentos da categoria correspondente. Para automassagem, escolha **Liberação** e marque o rolo ou a bola de massagem. A sugestão inicial usa uma série de 30 segundos com 15 segundos de descanso. **Força** e **Hipertrofia** incluem movimentos de core quando o foco é abdômen ou corpo inteiro. **Condicionamento** pode combinar força, core, cardio e funcional. Para um treino só com elásticos, selecione apenas **Elástico** em equipamentos. Exercícios com elástico que também dependem de barra ficam fora desse pedido.

Na biblioteca em revisão, **Corda** identifica a corda de pular. Marque **Corda naval** para trabalhar ondas e batidas. Para as variações de barra ancorada, selecione **Barra** e **Base para barra**. Marque **Barra fixa** para exercícios em suspensão, **Barra fixa baixa** para remada invertida, **Suporte de segurança** para as variações com suporte e travas, **Paralelas** para o mergulho e **Barra hexagonal** para o levantamento com essa barra. Para arrastar o trenó, selecione também as alças, a corda ou o cinto de tração conforme o equipamento disponível. O assistente também confere apoios como banco, blocos, caixa e cones. A lista de materiais acompanha os lotes disponíveis. Confira também o espaço, os pontos de ancoragem, as paredes e a estabilidade dos apoios. Os movimentos que exigem um parceiro ou auxiliar entram pela escolha manual do personal.

O assistente gera uma ficha por vez. Ele não recebe automaticamente nome, anamnese, medidas ou histórico. As instruções em linguagem natural podem ser interpretadas de forma incompleta. Use os filtros e faça a revisão profissional. O assistente não avalia lesões nem estabelece uma carga segura. Sem o modelo, o sistema informa a indisponibilidade e o editor manual continua acessível.

## Avaliar e acompanhar

Abra **Avaliação física** e depois **Nova avaliação**. Registre a data, pelo menos uma medida e, se necessário, a rotina, os cuidados e as anotações privadas. Use até uma casa decimal. Para usar o percentual informado, registre o valor medido e descreva o método. Para calcular uma estimativa, escolha um protocolo de dobras cutâneas. As circunferências incluem cintura, quadril, tórax, abdômen e ambos os braços, coxas e panturrilhas.

| Indicador | Cálculo |
| --- | --- |
| IMC | Peso em kg dividido pelo quadrado da altura em metros |
| Massa de gordura | Peso multiplicado pela porcentagem de gordura e dividido por 100 |
| Massa livre de gordura | Peso menos massa de gordura |
| Relação cintura/quadril | Cintura dividida pelo quadril, ambos em cm |

Com dados insuficientes o indicador fica em branco. O histórico compara o registro escolhido ao imediatamente anterior, mostrando a diferença na unidade original e em pontos percentuais para gordura corporal. O gráfico usa até dez medições do indicador selecionado em ordem de avaliação. A distância horizontal representa a sequência de coletas. Os indicadores são descritivos e não fazem diagnóstico.

**Editar** atualiza o registro e a lixeira pede confirmação antes da exclusão. A revisão no servidor impede sobrescrever uma alteração concorrente. **Baixar PDF** cria um arquivo com a marca atual, identificação, medidas, método e comparação. A anamnese fica fora desse arquivo. O relatório contém dados pessoais. Controle o acesso às cópias baixadas.

[Histórico](exemplos/avaliacao.png) · [Celular](exemplos/avaliacao-celular.png) · [Relatório com dados fictícios](exemplos/avaliacao.pdf)

## Dados e atualização

As avaliações são mantidas em uma tabela SQLite separada por conta e aluno. A API verifica a sessão e a existência do aluno. Elas não entram na resposta do editor, no link publicado, no cache offline do aluno ou no PDF de treino. A exclusão do aluno apaga as avaliações na mesma transação. Cópias de segurança e relatórios baixados dependem de gestão própria.

Para atualizar, pare a instância e faça backup consistente de todo o diretório de dados, incluindo os uploads. Preserve DATA_DIR e siga as instruções do [README](../README.md). A primeira inicialização cria a nova tabela. Preserve os modelos locais no servidor, fora do diretório público, e faça backup da chave de avaliações conforme o [guia de atualização](AVALIACOES-E-IMPORTACAO.md).

Use apenas dados fictícios na demonstração. A versão 0.4 criptografa o conteúdo das avaliações e as fotos de evolução. Os demais dados continuam exigindo proteção do disco. Para uso com alunos reais, valide base legal para os dados sensíveis, coleta mínima, transparência, retenção, exclusão, controle de acesso, criptografia do disco e backups e transporte HTTPS. A prévia privada é destinada ao proprietário do ambiente.
