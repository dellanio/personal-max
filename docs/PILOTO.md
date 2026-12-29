# PersonalMax 0.8 · Piloto comercial

Esta versão permite experimentar os relatórios por 30 dias, sem cartão, cobrança ou renovação automática. O objetivo é descobrir quais relatórios ajudam na rotina antes de definir preços. As contas existentes começam no Essencial. A ativação pelo próprio personal fica disponível para toda conta cadastrada nesta instalação.

## Experimentar

1. Crie uma conta gratuita e guarde o código de recuperação. O [guia inicial](exemplos/primeiros-passos.png) acompanha o cadastro do primeiro aluno, a montagem do treino e a revisão antes de publicar. Use dados fictícios. Reabra o guia em **Minha conta → Primeiros passos**.
2. Confirme o nome na publicação. Abra o link em uma janela privada e registre um treino. Em **Minha conta → Planos e uso**, confira o gráfico e altere o período entre 7, 30 e 90 dias.
3. Na [aba Planos](exemplos/piloto-planos.png), ative o Profissional. Volte à visão geral para conferir o aluno e baixar o CSV. O arquivo contém nomes e dados de atividade. Proteja a cópia e apague-a após o teste.
4. Ative o Estúdio e confira a data original de vencimento. Teste uma edição e uma publicação com um [professor convidado](EQUIPE.md).
5. Volte ao Essencial e reabra o link do aluno. O conteúdo, o histórico e as permissões da equipe continuam disponíveis.

| Plano | Recursos |
| --- | --- |
| Essencial | Editor, IA local, importação, avaliações, gestão, marca, colaboração e resumo de atividade |
| Profissional | Essencial, relatório por aluno com último registro no período e exportação CSV |
| Estúdio | Profissional e contagens de edições e publicações por professor convidado |

O servidor verifica os recursos a cada consulta. A primeira ativação inicia um ciclo de 30 dias corridos. Trocar de plano preserva o vencimento e retira pedidos pendentes. É possível voltar ao Essencial imediatamente e reativar os relatórios no tempo restante. Ao vencer, a conta volta ao Essencial. O ciclo gratuito opera sem cobrança. A versão 1.5 acrescenta uma [integração de teste opcional](PAGAMENTOS.md) com conta comercial separada. A área financeira do personal mantém os próprios lançamentos de alunos, independentes do plano.

## Habilitar a administração

A instalação inicia com a administração desativada. Use contas de confiança e valide a identidade do operador antes de conceder acesso.

1. Abra **Minha conta → Planos e uso → Planos → Identificador da conta** na conta do operador. Copie o UUID.
2. Configure `PILOT_ADMIN_IDS` no ambiente do servidor com os UUIDs autorizados, separados por vírgulas. Em Docker Compose, preencha o arquivo local `.env` e execute `docker compose up -d`. Para execução direta, defina a variável no ambiente do processo e reinicie o servidor. Mantenha os identificadores reais fora do repositório.
3. Em **Planos e uso → Administração**, confirme a senha atual. A autorização vale por dez minutos na sessão que a solicitou. Remova identificadores e reinicie o serviço para revogar acessos. Convites de professor não conferem acesso administrativo.
4. Com uma segunda conta, ative o Profissional e clique em **Pedir renovação**. O pedido pode ser retirado até a decisão. No painel administrativo, analise o número do pedido, plano, data e vencimento. Aprovar acrescenta 30 dias a partir do vencimento ou da aprovação, o que ocorrer por último. Recusar preserva o vencimento. Atualize a aba Planos do solicitante para conferir o histórico.

A renovação manual requer ao menos uma conta administradora configurada e cadastrada. Só pode haver um pedido pendente por conta e a solicitação fica disponível quando restam até 30 dias ou após o fim do ciclo. Se houver conflito entre abas, atualize o painel antes de repetir uma ação.

## Como interpretar os números

- **Visão geral** usa as fichas da própria conta, independentemente da participação na pesquisa. O período inclui hoje e segue Brasília. Treinos usam a data da sessão, inclusive lançamentos retroativos. Alunos ativos são alunos com ao menos uma sessão no período. Cada publicação conta uma vez, incluindo republicações. Restaurações e revogações ficam fora da contagem. Links ativos e alunos cadastrados são totais atuais.
- **Pesquisa do piloto** começa desligada. Após aceitar, o servidor mantém uma marcação por conta, dia e ação por até 90 dias. Registra cadastro de aluno, salvamento de treino, sugestão de IA, publicação e recebimento de sessão. Ações compartilhadas entram na conta responsável pela ficha. A sincronização conta no dia do recebimento. Não há coleta retroativa. As marcações contêm o identificador da conta e não incluem nomes de alunos, instruções, avaliações ou fotos.
- **Administração** mostra todas as contas cadastradas por plano e pedidos pendentes, sem e-mails ou fichas. O filtro de período afeta o uso e os testes de montagem. Cada ação conta contas participantes distintas. As categorias podem se sobrepor. A pesquisa mostra a resposta mais recente de cada participante. Com poucos participantes, trate os totais como confidenciais.
- **Sair da pesquisa** apaga as marcações e a resposta no banco ativo. O histórico do plano e as fichas permanecem. A [exportação da conta](PRIVACIDADE.md) inclui `piloto.json`. A exclusão da conta remove também seus registros do piloto. Cópias de segurança seguem a política operacional da instalação.

## Teste de montagem

Em **Visão geral**, abra **Fazer teste** para montar uma ficha fictícia, conferir o destinatário e simular a primeira série. O [guia de validação](VALIDACAO.md) contém a ficha, a forma de comparação e o roteiro para entrevistas. O resultado exige um aceite próprio e pode ser apagado nessa mesma tela. Na administração, o período selecionado também filtra os testes compartilhados. As medianas exigem pelo menos três contas.

## Validação em campo proposta

Para conduzir a rodada da 2.0, consulte o [roteiro da equipe](piloto/ROTEIRO.md) e a [ficha de decisão](piloto/REGISTRO.md). A abertura depende dos quatro pareceres da base e da decisão do titular.

Convidar de 8 a 12 profissionais com rotinas diferentes. Começar com uma ficha fictícia de oito exercícios, medir o tempo até a publicação e a primeira série e registrar dificuldades de busca, seleção do aluno e conexão. Ao fim do ciclo, comparar uso dos relatórios, pedidos de renovação e entrevistas. Tratar a intenção de pagamento como hipótese. A amostra é pequena e a participação na pesquisa é voluntária.

Antes de compartilhar uma instalação com terceiros, validar HTTPS, restauração do backup, privacidade, direitos de uso das mídias e suporte. Siga o [guia de operação](OPERACAO.md).
