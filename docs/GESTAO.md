# Gestão no PersonalMax 0.2

Entre em **Gestão** na barra de navegação. As três seções estão liberadas na demonstração e nas contas cadastradas. Não há assinatura, taxa da plataforma nem processamento de pagamentos nesta versão. Todos os valores, nomes e imagens dos exemplos servem para teste.

## Acompanhamento

[Ver a tela](exemplos/gestao.png)

- **Precisam de atenção** reúne alunos com pelo menos um alerta ativo. A mesma pessoa pode aparecer nas duas categorias, mas entra só uma vez no total.
- **Sem registro** considera o último treino concluído. Para uma ficha publicada sem registro, o prazo começa na primeira publicação do aluno. O padrão é sete dias. Em **Configurar alertas**, o personal pode escolher de 1 a 90 dias. Um treino feito sem rede só atualiza o alerta depois de sincronizado.
- **Vencimentos** inclui fichas vencidas e as que vencem de hoje até os próximos sete dias. Edite a data clicando no nome do aluno no editor. A ficha continua disponível depois da data.
- Clique em um nome para abrir o treino. No menu de três pontos, adie o alerta por 1, 3 ou 7 dias. Para reativá-lo antes do prazo, selecione **Adiados** e use o mesmo menu.
- Em **Contato**, revise a mensagem. O número brasileiro com DDD é opcional no cadastro do aluno. Sem número, selecione o destinatário no WhatsApp. O aplicativo não dispara mensagens automaticamente.

Os alertas são exibidos no sistema. Não há notificações automáticas fora do PersonalMax. Uma ausência de registros pode significar que o aluno treinou sem marcar as séries.

## Financeiro

[Ver no computador](exemplos/financeiro.png) · [Ver no celular](exemplos/financeiro-mobile.png)

1. Em **Dados de pagamento**, informe uma chave Pix ou uma URL HTTPS do seu provedor. Para remover o dado, salve o campo em branco. A plataforma não cria chave, boleto ou checkout.
2. Em **Nova cobrança**, escolha o aluno, dê um nome ao plano, digite o valor em reais e escolha o vencimento. O registro fica na sua área privada. O cadastro de cobrança não envia mensagem.
3. Use o ícone de mensagem para preparar um lembrete. Confira nome, número, data, valor e instruções. Ao abrir o WhatsApp, o número e o texto preparados são passados ao serviço externo. Você pode editar o texto antes de abrir o aplicativo ou copiá-lo.
4. Confira a transferência na sua conta e clique em **Dar baixa**. Informe a data de recebimento. Se houve erro, **Desfazer recebimento** reabre o lançamento. Isso não opera nenhuma transação bancária.
5. Use **Repetir no próximo mês** para preparar uma nova cobrança com o mesmo aluno, plano e valor. O vencimento usa o último dia do mês quando o dia original não existe. Confirme para salvar. Não há recorrência automática. Apenas cobranças em aberto podem ser editadas ou apagadas.

Os totais são agrupados por mês de **vencimento**. Recebido, a receber e em atraso são categorias exclusivas. Um vencimento de hoje continua a receber até amanhã. Clique em um total para filtrar a lista por situação. A busca por nome ou plano filtra somente as linhas. Atraso no pagamento não bloqueia o treino.

## Minha marca

[Configuração](exemplos/marca.png) · [Página do aluno](exemplos/aluno-marca.png) · [PDF personalizado](exemplos/marca.pdf)

1. Ative **Usar marca própria** e informe o nome. Carregue um logo ou mantenha a foto do personal. Escolha a cor no seletor e confira a prévia em fundo claro e escuro. O tom de textos pequenos pode variar para manter o contraste.
2. Opcionalmente, informe um nome curto de até 32 caracteres com letras minúsculas sem acento, números e hífens entre palavras. O endereço usa o formato `/t/nome-da-marca/código-individual`. O nome curto não é um domínio exclusivo. O código individual continua obrigatório.
3. Escolha se deseja ocultar o crédito “Feito com PersonalMax” na página e no PDF. Os créditos das mídias permanecem disponíveis. Salve a marca.
4. Abra a ficha em **Treinos**. A visualização e o PDF do rascunho já usam a marca salva. Para atualizar a versão do aluno, publique novamente e confira o nome do destinatário.

A marca publicada é parte da versão da ficha. Desativá-la preserva as configurações e não altera publicações anteriores. Republicar mantém os endereços anteriores válidos. Revogar invalida todos os endereços daquela publicação no servidor. Uma cópia offline pode permanecer legível enquanto não houver reconexão.

## Dados e operação

Telefone, dados de pagamento, cobranças e configurações de alertas ficam fora da ficha pública. Esses dados privados permanecem no SQLite do personal. A exclusão de um aluno remove suas cobranças junto com seus demais registros. A chave Pix e os links de pagamento devem ser tratados como dados privados. A URL individual do treino deve ser compartilhada somente com o aluno. Use dados de teste na prévia.

A versão 0.2 aceita bancos da 0.1 sem migração manual. Os novos campos são opcionais. Mantenha o diretório de dados e uma cópia de segurança antes de atualizar. Reinicie a API com o novo build e recarregue as abas. Ao salvar operações de gestão, o histórico local de desfazer do editor é reiniciado para impedir que um atalho reverta uma baixa de pagamento.
