# Pagamentos em ambiente de teste

O PersonalMax continua com o Essencial e o piloto gratuito. A integração com o SDK oficial da Stripe é opcional e aceita somente credenciais de teste. A escolha de provedor é técnica e provisória. O produto não inicia uma contratação nem coleta cartão. A página de pagamento é hospedada pelo provedor.

## Configuração da assinatura

Use uma instalação isolada, com contas fictícias e HTTPS. Mantenha `BILLING_SANDBOX` vazio nas demais instalações. Para ensaiar com a conta de testes autorizada, configure as variáveis no servidor, sem gravar valores no Git.

| Variável                                            | Finalidade                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| `BILLING_SANDBOX`                                   | Só o valor `1` habilita a integração                                        |
| `PUBLIC_ORIGIN`                                     | Endereço HTTPS oficial, sem barra final                                     |
| `STRIPE_TEST_KEY`                                   | Chave secreta de teste iniciada por `sk_test_`                              |
| `STRIPE_TEST_ACCOUNT`                               | Identificador da conta comercial de teste da plataforma                     |
| `STRIPE_TEST_WEBHOOK_SECRET`                        | Segredo do endpoint de eventos da conta comercial                           |
| `STRIPE_TEST_PRO_CENTS`, `STRIPE_TEST_STUDIO_CENTS` | Valores mensais simulados em centavos de real, inteiros de 100 a 99.999.999 |

Configure o destino da conta comercial em `/api/billing/events`. Use eventos completos, com a versão da API compatível com o SDK fixado no pacote. O proxy precisa preservar o corpo bruto e o cabeçalho de assinatura. Use eventos de conclusão, vencimento e pagamento assíncrono de checkout, atualizações e encerramento de assinatura, fatura paga e com falha, pagamento aprovado, cancelado ou com falha e estorno. O SDK confere assinatura e horário antes do processamento. O servidor confere conta, identificadores, moeda BRL, centavos, situação da assinatura e pagamento da fatura diretamente no provedor.

## Operação da assinatura

1. Em **Minha conta → Planos e uso → Ver planos**, escolha o teste Profissional ou Estúdio. Conclua um ciclo gratuito ativo ou retire a solicitação de renovação antes de testar.
2. Abra o checkout e use somente os dados de teste previstos pelo provedor. O retorno ao aplicativo não libera relatórios. A liberação depende da conciliação por evento ou do botão **Conferir pagamento**.
3. Em caso de conexão interrompida, retome a mesma operação. Confira também no painel do sandbox se houver divergência. Um novo checkout para a mesma assinatura exige encerrar o anterior.
4. A renovação confirmada usa o novo fim do período. Falha, estorno, disputa, vencimento ou cancelamento suspendem os relatórios pagos. Na simulação não há carência. O cancelamento encerra a assinatura imediatamente. As fichas, os links e os registros continuam disponíveis.

Os pedidos e eventos ficam fora do editor. O servidor guarda identificadores de referência e valores, sem número de cartão, cópia do evento completo ou URL do checkout. Eventos duplicados são ignorados e eventos antigos não reabrem pedidos encerrados. A limpeza diária abrange os eventos processados e os pedidos cancelados, vencidos ou de recebimento direto integralmente estornados com mais de 90 dias de criação. A exportação da conta inclui `pagamentos-teste.json` sem credenciais, identificadores do provedor ou atalhos de pagamento. Excluir a conta apaga os registros locais. Antes de desativar o ambiente, encerre as assinaturas de teste e confira os dados mantidos pelo provedor.

## Recebimentos de alunos pelo profissional

A segunda integração é optativa e exige Stripe Connect no ambiente de teste. Além das variáveis anteriores, informe `STRIPE_TEST_CONNECT_SECRET` com o segredo de um **segundo** destino, configurado para as contas conectadas em `/api/billing/connect-events`. Deixe o valor vazio para ocultar a criação de recebimentos. Os dois segredos devem ser distintos. Configure os eventos de checkout, pagamento, estorno e disputa nos destinos pertinentes. Os dados de uma conta conectada nunca liberam um plano da plataforma.

1. Em **Gestão → Financeiro**, selecione **Vincular conta de teste**. Conclua o cadastro fictício na página da Stripe para uma conta padrão no Brasil e volte para **Conferir vínculo**. Somente a liberação de pagamentos pelo provedor habilita o botão para gerar o link. Use **Reabrir cadastro** para renovar uma página vencida.
2. Para alunos de mesmo nome, confira o número da posição atual na lista, igual ao exibido na agenda. Escolha uma cobrança fictícia em aberto entre R$ 1,00 e R$ 999.999,99 e gere o link de teste. A operação pertence à conta conectada. O checkout leva o valor e uma referência aleatória, sem nome do aluno, descrição do plano ou dados do treino. Abra a página em outra guia. O sistema não envia mensagens. Ao voltar do checkout, o aluno vê a mesma página informativa em caso de conclusão ou cancelamento. Essa página não cria sessão administrativa nem confirma a baixa.
3. **Conferir recebimento** consulta a operação na conta conectada. A baixa automática depende do pagamento integral verificado. A data da baixa usa UTC−3. Mudança de valor, vencimento, descrição, baixa por Pix ou exclusão da cobrança exige conferência, sem substituir o que o personal registrou. Cancele um link aberto antes de mudar a cobrança. Se já compartilhou o endereço e mudou o valor, o link original pode continuar válido no provedor até ser cancelado ou expirar.
4. Um estorno integral desfaz somente a baixa realizada pelo mesmo pedido. Estorno parcial ou disputa exige revisão. O painel mostra **Em análise no provedor** se a primeira confirmação já encontrar uma disputa. Exibe **Revisar conciliação** diante de divergências locais ou de uma baixa anterior em revisão. Confira a situação na Stripe. Uma baixa manual continua editável. Uma baixa confirmada pelo provedor fica protegida contra alterações locais enquanto estiver conciliada.
5. Se um pagamento assíncrono for recusado, use **Encerrar tentativa recusada**. O servidor confere de novo a página encerrada, a recusa e a ausência de valor recebido. Um pagamento que tiver sido confirmado nesse intervalo será conciliado. A liberação de um novo link depende da confirmação de cancelamento sem crédito pelo provedor. Alguns fluxos do Checkout não aceitam o cancelamento do pagamento pela API. Nessa situação, mantenha a tentativa em conferência e consulte o provedor antes de prosseguir. Homologue esse comportamento no sandbox escolhido.
6. **Pausar recebimentos** impede novos links. Links já emitidos ainda exigem conferência ou cancelamento. A pausa preserva o perfil para retomada. Para encerrar a conta de teste ou revogar o acesso na Stripe, confira primeiro as operações pendentes no provedor. A exclusão local apaga as referências locais, sem apagar a conta de terceiros.

Quando uma baixa ou um estorno chega durante a edição de um treino, o editor pode salvar novamente com a revisão atual. Ele incorpora as faturas às ações de desfazer e refazer somente se os outros dados do servidor permaneceram iguais e o profissional não alterou faturas. Se houver conflito, o rascunho continua na aba. Copie as mudanças antes de recarregar.

## Exclusão de aluno

Antes de excluir o aluno, revogue as fichas publicadas. Se houver um pedido em aberto, recusado, em análise ou com divergência, use **Conferir no Financeiro** para revisar os recebimentos. Encerre os links ainda válidos quando necessário. Com a integração desativada, consulte a Stripe diretamente.

**Excluir só os dados locais** exige uma confirmação específica para os pedidos atuais. A verificação se repete no servidor durante a exclusão. Se outra aba abrir uma nova tentativa, mesmo com o mesmo valor, confira novamente antes de confirmar. A exclusão apaga os pedidos e eventos daquele aluno no PersonalMax. Ela não cancela links, não movimenta dinheiro e não apaga a conta do profissional. Links que continuarem válidos na Stripe poderão receber pagamentos sem conciliação posterior no PersonalMax.

O arquivo da conta contém o estado do vínculo e um resumo das cobranças. A exportação por aluno inclui apenas as respectivas operações. Guarde os comprovantes fiscais e o registro de homologação no sistema autorizado antes de qualquer uso com pessoas reais.

## Antes de qualquer lançamento

Os testes automatizados usam o SDK e um simulador HTTP em loopback. Não substituem uma sessão no sandbox autorizado. Validar preços, impostos, contrato, carência, estorno parcial, cancelamento, comprovantes, proteção de dados e retenção com os responsáveis antes de definir a operação comercial. Manter as cobranças reais desativadas.
