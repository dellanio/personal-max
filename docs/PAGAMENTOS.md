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

## Operação

1. Em **Minha conta → Planos e uso → Ver planos**, escolha o teste Profissional ou Estúdio. Conclua um ciclo gratuito ativo ou retire a solicitação de renovação antes de testar.
2. Abra o checkout e use somente os dados de teste previstos pelo provedor. O retorno ao aplicativo não libera relatórios. A liberação depende da conciliação por evento ou do botão **Conferir pagamento**.
3. Em caso de conexão interrompida, retome a mesma operação. Confira também no painel do sandbox se houver divergência. Um novo checkout para a mesma assinatura exige encerrar o anterior.
4. A renovação confirmada usa o novo fim do período. Falha, estorno, disputa, vencimento ou cancelamento suspendem os relatórios pagos. Na simulação não há carência. O cancelamento encerra a assinatura imediatamente. As fichas, os links e os registros continuam disponíveis.

Os pedidos e eventos ficam fora do editor. O servidor guarda identificadores de referência e valores, sem número de cartão, cópia do evento completo ou URL do checkout. Eventos duplicados são ignorados e eventos antigos não reabrem pedidos encerrados. Eventos processados e pedidos cancelados ou expirados com mais de 90 dias são limpos diariamente. A exportação da conta inclui `pagamentos-teste.json` sem credenciais, identificadores do provedor ou atalhos de pagamento. Excluir a conta apaga os registros locais. Antes de desativar o ambiente, encerre as assinaturas de teste e confira os dados mantidos pelo provedor.

## Antes de qualquer lançamento

Os testes automatizados usam o SDK e um simulador HTTP em loopback. Não substituem uma sessão no sandbox autorizado. Validar preços, impostos, contrato, carência, estorno parcial, cancelamento, comprovantes, proteção de dados e retenção com os responsáveis antes de definir a operação comercial. Manter as cobranças reais desativadas.
