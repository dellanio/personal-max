# PersonalMax 0.8 · Teste de montagem

O teste mede o tempo de montagem de uma ficha de oito exercícios e o tempo para concluir a primeira série na tela do aluno. Qualquer plano ou demonstração permite fazer o teste e baixar um CSV. Para participar da pesquisa com um resultado, é preciso ter conta.

[Editor no computador](exemplos/teste-montagem.png) · [Editor no celular](exemplos/teste-celular.png) · [Simulação do aluno](exemplos/teste-aluno.png)

## Roteiro do participante

1. Abra **Minha conta → Planos e uso → Visão geral → Fazer teste**. Os exemplos usam nomes fictícios. Não digite dados de alunos reais.
2. Se quiser comparar, cronometre a montagem da ficha abaixo em sua ferramenta habitual, em uma área de testes. Comece com uma ficha vazia e pare ao confirmar o destinatário. Não envie mensagens ou links. Anote o tempo em minutos e segundos.
3. No PersonalMax, clique em **Iniciar teste**. Reproduza a ficha na ordem indicada. Use a busca ou arraste os exercícios no computador. No celular, toque em **Ver ficha** para consultar a sequência. A faixa de progresso mostra a primeira linha que ainda precisa de atenção.
4. Clique em **Simular publicação**, confira o nome completo e confirme. O exercício usa um rascunho temporário. Não cria aluno, publicação, link, cobrança ou registro de sessão. O cronômetro continua ao trocar de aba. Recarregar descarta o rascunho.
5. Na tela do aluno, toque em **Iniciar treino** e em **Concluir série**. Apenas simule os comandos. Nenhuma atividade física é necessária.
6. Confira os tempos. Se mediu o tempo de montagem na outra ferramenta, informe em `mm:ss`. A dificuldade principal também é opcional. Baixe o CSV ou escolha **Sair sem enviar**. Você pode compartilhar o resultado separadamente, depois de revisar os dados.

### Ficha de referência

Destinatária fictícia **Ana Carvalho**. Deixe todas as cargas em branco. A ficha serve para testar a interface.

| Ordem | Exercício | Séries | Repetições | Descanso |
| --- | --- | --- | --- | --- |
| 1 | Agachamento livre | 3 | 12 | 60 s |
| 2 | Supino reto com barra | 3 | 10 | 90 s |
| 3 | Remada baixa | 3 | 12 | 60 s |
| 4 | Mesa flexora | 3 | 12 | 60 s |
| 5 | Puxada frontal | 3 | 10 | 90 s |
| 6 | Elevação lateral | 3 | 12 | 60 s |
| 7 | Rosca direta | 2 | 12 | 60 s |
| 8 | Tríceps corda | 2 | 12 | 60 s |

## Dados e interpretação

- **Montagem** começa no clique em Iniciar teste e termina na confirmação do destinatário correto. Uma tentativa de confirmação com outro destinatário exige correção. Só registramos se houve alguma tentativa incorreta.
- **Primeira série** vai da confirmação até o clique em Concluir série. Inclui a interação com a simulação no mesmo navegador. A abertura de um link pela rede tem um ensaio próprio, descrito abaixo.
- **Comparação** usa a diferença entre o tempo habitual informado e a montagem no PersonalMax. Um valor positivo indica menos tempo no PersonalMax. O painel calcula a mediana dessas diferenças individuais entre quem informou os dois tempos.
- **CSV** registra os dois tempos medidos em milissegundos, o tempo habitual em segundos, a indicação de destinatário incorreto e a resposta opcional sobre dificuldade. Cada etapa admite até duas horas para compartilhamento.
- **Compartilhamento** exige aceite específico e o clique em Compartilhar resultado. O servidor mantém o último envio por conta com a data de recebimento por até 90 dias de calendário, no horário de Brasília. O envio substitui o anterior, sem incluir nomes, exercícios, observações ou textos digitados na busca. O teste e a pesquisa geral de uso têm controles independentes. Em **Visão geral → Apagar resultado**, o participante pode retirar o teste. A cópia integral da conta inclui o resultado em `piloto.json`. A exclusão da conta remove também esse registro. Arquivos CSV já baixados permanecem sob controle de quem os recebeu.
- **Administração** mostra a quantidade de contas com resultados no período de 7, 30 ou 90 dias. A partir de três contas, mostra as medianas, a quantidade de contas com erro de destinatário e as dificuldades relatadas. A comparação exige três pares de tempos. Trate totais de grupos pequenos com cuidado. O [guia do piloto](PILOTO.md) descreve as permissões.

## Roteiro de entrevista proposto

O [roteiro da equipe](piloto/ROTEIRO.md) detalha a condução e o uso da [planilha de campo](superpowers/plans/2026-12-29-homologacao-piloto.xlsx). A planilha aceita as cinco colunas de `teste-personalmax.csv`. Use uma cópia privada e cole somente os valores da linha de resultado.

Convidar de 8 a 12 profissionais com rotinas diferentes. Incluir pessoas que usam planilhas, aplicativos e equipes de estúdio. Explicar o propósito e combinar a forma de registro antes de iniciar. Não guardar dados de alunos, credenciais, links privados ou gravações sem autorização.

1. Como você montou e entregou a última ficha? Qual parte ocupou mais tempo?
2. Faça a tarefa de oito exercícios nas duas ferramentas. Observe sem orientar os cliques. Anote buscas repetidas, necessidade de ajuda, correção do aluno escolhido e interrupções. Alterne a ordem das ferramentas entre participantes para reduzir o efeito de aprendizado. Se fizer o PersonalMax primeiro, preserve o resultado na aba ou no CSV durante a segunda medição.
3. Qual exercício foi mais difícil de localizar? O que ajudou a conferir o destinatário?
4. Em uma instalação de teste acessível, abra uma ficha fictícia publicada em um aparelho de entrada. Após o primeiro carregamento com rede, entre no modo avião entre séries. Reabra, conclua, reconecte e confira se apareceu exatamente uma sessão no histórico. Registre o aparelho, o navegador, o tipo de rede e qualquer perda de progresso.
5. Quais relatórios ou recursos de gestão substituiriam uma tarefa que você já realiza? Como você decide se vale pagar por essa ferramenta?

Registrar separadamente as tentativas interrompidas. O painel considera apenas testes concluídos e compartilhados. Familiaridade com o editor, ajuda visual, ordem dos testes e autoseleção podem afetar a comparação. Nenhuma entrevista foi conduzida nesta entrega.

## Ensaio reproduzível de abertura

Com as [dependências instaladas](../README.md#executar) e Chromium disponível, execute na raiz do projeto.

```sh
npm run check:release
npm run opening -- --release
```

O ensaio publica a [ficha de referência](#ficha-de-refer%C3%AAncia) sem carga em banco temporário na porta 3931. Confere a destinatária, os oito exercícios e os parâmetros recebidos antes de medir. Abre o link cinco vezes, cada vez em um contexto novo, com tela de 390 × 844, densidade 2, CPU com desaceleração de 2×, latência de 100 ms e limites de 4 Mb/s para download e 1 Mb/s para upload. Mede da navegação até dois quadros de animação após detectar o botão **Iniciar treino** visível, habilitado e com o centro acessível ao toque. Se o botão mudar ou ficar indisponível, a contagem dos quadros recomeça. Confere a ficha carregada e grava apenas a configuração, a identificação do navegador e processador e os tempos em `test-results/opening.json`. A meta é mediana de até 2.000 ms. O comando retorna erro acima da meta. Execute sem outros testes concorrentes.

A opção `--release` exige o manifesto de produção. O ensaio confere o modo da API e identifica o cenário e a ficha nos campos `mode` e `fixture` do JSON. Para desenvolvimento, `npm run build` seguido de `npm run opening` permite medir o pacote interno. Não use esse resultado como medição de produção.

O script usa um servidor local e emulação no Chromium. A medição exclui a abertura do WhatsApp, o tempo de toque do usuário e a reprodução completa dos vídeos. O resultado em uma academia depende do aparelho, conexão, servidor e volume do histórico de treinos.

### Perfis complementares

Para testar mais dois perfis no mesmo pacote de produção, rode `npm run opening -- --release --profiles`. Feche os outros ensaios antes da medição. O comando calibra o cronômetro com um botão incorreto, um botão desabilitado, um oculto e outro que desaparece. Depois mede os três perfis em sequência, cada um com cinco contextos independentes, densidade 2 e a mesma ficha.

| Perfil emulado | Tela em px | CPU | Latência | Receber e enviar | Arquivo em `test-results/` |
| --- | --- | --- | --- | --- | --- |
| Referência | 390 × 844 | 2× | 100 ms | 4 e 1 Mb/s | `opening.json` |
| Tela compacta | 320 × 640 | 2× | 100 ms | 4 e 1 Mb/s | `opening-compact.json` |
| Rede e CPU limitadas | 360 × 740 | 4× | 180 ms | 2 e 0,5 Mb/s | `opening-limited.json` |

O campo `measurement` deve indicar `emulated`. Confira que a execução terminou e que existem cinco tempos. Um perfil interrompido durante a medição fica sem mediana. Só a referência tem meta definida de 2.000 ms. Os outros perfis ajudam a localizar gargalos. Mantenha todos separados das [medições em aparelhos físicos](piloto/ROTEIRO.md#aparelhos).

### Medição de referência

As medições históricas usaram a ficha de demonstração anterior à padronização pela ficha de campo. Foram executadas em Chromium 156.0.8078.79 em Linux, com processador AMD EPYC 9V45. Novos ensaios podem variar com a carga da máquina.

| Versão | Cinco aberturas em ms, na ordem do teste | Mediana |
| --- | --- | --- |
| 0.7 · `cd7c1eb` | 1363, 1307, 1300, 1328, 1311 | 1311 ms |
| 0.8 · com pré-carregamento da tela do aluno e compactação de JS e CSS | 1043, 969, 944, 986, 934 | 969 ms |

Ambas as versões atenderam à meta nesse cenário. A diferença observada entre as medianas foi de 342 ms. Esses números medem desempenho técnico em ambiente controlado. O teste de montagem e as entrevistas têm outras métricas.
