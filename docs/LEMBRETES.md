# Lembretes do portal

## Escolha do aluno

Em **Portal do aluno → Lembretes**, escolha **Avisos no portal**, **Web Push neste aparelho** ou ambos. Marque **Aulas** e/ou **Vencimentos**, confira o fuso e o período de silêncio e selecione **Salvar lembretes**. Os dois canais começam desligados. O navegador só pede permissão ao salvar com Web Push selecionado. Recusar preserva as outras escolhas e o acesso à agenda, às fichas e à evolução. Em caso de edição simultânea, use **Recarregar lembretes** para conferir as preferências atuais antes de salvar de novo.

Os avisos internos aparecem no próprio portal enquanto houver conexão. Eventos, horários e avisos internos são preferências do vínculo com aquele personal. Web Push exige autorização em cada aparelho. Para parar, desmarque o canal e salve. Sair, entrar em outra conta no mesmo navegador ou deixar a sessão vencer encerra os envios para essa sessão. A permissão do navegador pode permanecer concedida. Para removê-la, use as configurações do site no aparelho.

| Evento                      | Quando o lembrete pode aparecer                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Aula agendada ou confirmada | Nos 60 minutos anteriores ao início, até começar. Uma remarcação invalida o horário anterior.                 |
| Fatura em aberto            | A partir das 9h locais do dia do vencimento, até o pagamento ou o fim desse dia. O aviso omite plano e valor. |

O fuso dos lembretes usa a base IANA. O padrão é `America/Sao_Paulo` e o silêncio vai das 22h às 7h, incluindo o início e liberando no fim. Dois horários iguais desativam o silêncio. Se o silêncio terminar a tempo, o lembrete ainda pode chegar dentro da janela. O horário da aula na agenda conserva o fuso escolhido pelo personal. O WhatsApp continua manual.

## Ativação opcional do Web Push

Sem configuração VAPID, os avisos internos funcionam sozinhos. Antes de qualquer piloto, validar custos, provedores, tratamento dos dados, prazos e autorização com o titular. Homologar em aparelhos e navegadores reais, inclusive com tela bloqueada, sem conexão, com permissão recusada e após sair. Em produção, usar HTTPS na origem do portal e preservar as proteções de sessão descritas em [Portal do aluno](PORTAL.md).

1. Use um par de chaves VAPID P-256 em base64url exclusivo da instalação. A biblioteca local inclui o comando `node node_modules/web-push/src/cli.js generate-vapid-keys`. Gere o par uma vez em terminal protegido, sem registro de saída.
2. Configure no servidor `VAPID_SUBJECT` com um endereço de contato no formato `mailto:suporte@example.org`, `VAPID_PUBLIC_KEY` com a chave pública e `VAPID_PRIVATE_KEY` com a privada. Guarde a privada no gerenciador de segredos da instalação, fora de versões, arquivos públicos, relatórios e variáveis do cliente. O Compose repassa as três variáveis ao processo.
3. Reinicie o serviço. O portal autenticado disponibiliza apenas a chave pública. Configuração ausente, parcial ou inválida desativa o transporte. Para desligar, limpe as três variáveis e reinicie. Desativar ou trocar o par remove as inscrições anteriores e suas filas. Cada aluno pode ativar novamente no aparelho.
4. Para homologação, use uma conta de teste e um aparelho autorizado. Confira o aviso genérico, o clique que abre `/portal` e a interrupção após sair, revogar o acesso, cancelar ou pagar. O envio depende do navegador e do provedor. Testes locais com transporte simulado não garantem entrega em produção.

O servidor só aceita os caminhos de inscrição HTTPS específicos do Firebase Cloud Messaging, Mozilla Push e Apple Web Push. Outros provedores, portas explícitas, credenciais na URL, parâmetros, fragmentos e caminhos não previstos são recusados. O transporte não segue redirecionamentos. As notificações enviam apenas uma referência aleatória, sem nome, texto da ficha, dados de saúde, horário da aula ou cobrança. O provedor recebe metadados de roteamento e do horário da entrega.

## Fila, privacidade e manutenção

O processo Node verifica as janelas ao iniciar e a cada 30 segundos. A fila SQLite separa dispositivo, evento, revisão e instante. Usa a revisão da ocorrência da agenda e a data vigente da fatura em aberto. Antes de cada tentativa, confere novamente a sessão verificada, o vínculo, a inscrição, as escolhas, o horário e o evento. Uma falha temporária permite mais duas tentativas, após um e cinco minutos contados da tentativa anterior. Nenhuma ocorre após o vencimento. Respostas 404 ou 410 eliminam apenas a versão da inscrição que originou o envio. Renovar as chaves invalida os envios pendentes desse aparelho. Alterar o fuso recalcula o horário e preserva a confirmação de avisos já exibidos para a mesma data de vencimento.

O provedor pode reter uma mensagem por até cinco minutos, limitada ao tempo restante da janela. A mesma referência acompanha as tentativas. O worker exige confirmação online da sessão antes de exibir o aviso e consome essa confirmação uma só vez. Um envio já aceito pelo provedor não pode ser recolhido. Sem confirmação, o aplicativo evita exibir o aviso. Uma falha depois da confirmação pode impedir a exibição. O navegador ou o sistema operacional pode apresentar um aviso próprio. Não há garantia de entrega. A API do portal e as notificações ficam fora do cache dos treinos.

- As preferências permanecem enquanto existir o vínculo. O servidor guarda a inscrição cifrada pelo cofre da instalação e usa resumos do endpoint e da chave pública para identificar duplicações e trocas. Preserve a chave do cofre nas rotinas de backup e restauração.
- A inscrição dura, no máximo, a sessão do portal de sete dias. Desligar Web Push, sair ou trocar de conta no navegador remove o registro e sua fila. Sessões e inscrições vencidas são limpas no próximo ciclo. A validade é conferida também no envio e na exibição.
- As tentativas pendentes são eliminadas no primeiro ciclo após o início da aula ou o fim do dia da fatura. A confirmação de exibição da fatura permanece até a data terminar em UTC−12 para evitar duplicação após uma mudança de fuso. Revogar ou substituir o vínculo e excluir aluno ou conta eliminam os respectivos dados em cascata.
- Na exportação do aluno ou da conta, `lembretes.json` traz preferências, número de aparelhos ativos e entregas ainda retidas. Não inclui endereços de envio, chaves, identificadores de sessão ou referências de entrega. Os horários operacionais são instantes UTC em milissegundos.
- O log de processamento registra apenas totais de envios aceitos, inscrições expiradas e falhas. Aceite pelo provedor não comprova visualização. Se houver falhas, confira o HTTPS, a configuração VAPID e as permissões do navegador antes de pedir uma reinscrição.

## Validação local

Execute `node --test tests/reminders.test.ts` e, em seguida, `npm run build && node tests/reminders.mjs`. As verificações usam dados fictícios, SQLite temporário, SMTP local, relógio controlado nos cenários de fila e transporte simulado. O Chromium exercita o worker gerado, o teclado, a recusa, o navegador sem suporte e larguras de 320 a 1440 px. Nenhum push real é enviado por esses testes.
