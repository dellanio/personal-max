# Domínio próprio para entrega

O titular de uma conta cadastrada pode disponibilizar um endereço curto para cada ficha publicada. O endereço com a sua marca redireciona para a ficha no endereço oficial. O aluno vê o endereço oficial após abrir o atalho. O acesso offline, o histórico e o PDF ficam na origem oficial. A sessão administrativa e o portal nunca passam pelo domínio personalizado.

## Antes de habilitar

1. Em ambiente autorizado de testes, defina `PUBLIC_ORIGIN` com a origem HTTPS oficial. Em `CUSTOM_DOMAIN_TARGET` use o nome DNS do proxy de entrega operado pela equipe, em minúsculas, sem protocolo, porta ou caminho. Por exemplo, `entrega.personal.example`. O valor vazio desabilita a funcionalidade. A mudança exige reiniciar o serviço.
2. Configure o proxy para preservar o cabeçalho `Host`, conferir SNI, redirecionar HTTP para HTTPS e enviar ao Node somente a origem oficial e os subdomínios aprovados. Não registre caminhos de treino ou valores de cookies. Use chave de cache por origem, respeite `Vary: Host` e `Cache-Control: no-store`. Não reutilize respostas entre subdomínios. Mantenha a porta do Node privada.
3. O operador é responsável pela emissão e renovação dos certificados no proxy. Habilite apenas nomes verificados. O aplicativo usa DNS para comprovar controle e destino. A verificação TLS conecta exclusivamente ao destino da instalação na porta 443, com o subdomínio como SNI. O Node valida a cadeia, a vigência e a identidade do certificado. Não há emissão ou contratação automática.
4. Ensaiar DNS, remoção e expiração com as contas de teste antes de ativar para clientes. Verifique o acesso oficial e a consulta local de saúde descrita em [Operação](OPERACAO.md).

## Configurar e compartilhar

Em **Gestão → Minha marca → Domínio próprio**, cadastre um subdomínio como `treino.estudio.example`. Cada titular tem uma configuração e o nome é exclusivo. Solicitações pendentes reservam o nome por 24 horas.

Cadastre no provedor DNS o TXT em `_personal-max.treino.estudio.example` com o valor gerado e o CNAME de `treino.estudio.example` para o destino exibido. Alguns provedores completam a zona automaticamente. Mantenha os dois registros durante todo o uso. Clique em **Verificar DNS e TLS**. O estado passa de aguardando comprovação a verificado quando o TXT confere. O endereço só fica ativo após confirmar também o destino e o certificado.

Ao publicar ou abrir um compartilhamento, o endereço oficial é a escolha inicial. Selecione **Usar domínio próprio** para gerar um atalho. Cada atalho usa um identificador aleatório independente. Ele é confidencial. Compartilhe só com o aluno destinatário. O domínio personalizado aceita somente GET ou HEAD do caminho exato do atalho daquela conta. A resposta usa redirecionamento temporário sem cache nem envio de referência.

## Monitoramento e revogação

A aplicação revalida nomes ativos ao iniciar e a cada dez minutos. Durante a verificação inicial ou se a gravação da suspensão falhar, bloqueia a entrega até uma verificação bem-sucedida. Uma falha no monitor gera um aviso operacional sem dados de aluno. Se o TXT, o CNAME ou o TLS falhar, o nome ativo é suspenso e os atalhos são eliminados, mesmo que a sessão termine durante a consulta. Uma resposta atrasada não altera um registro revogado ou já verificado de novo. O encaminhamento também é bloqueado imediatamente após o vencimento do certificado ou uma hora sem confirmação recente. Corrija os registros ou o certificado, verifique novamente e gere novos atalhos. Após sete dias de suspensão sem nova verificação, o nome volta a ficar disponível.

Se uma [restrição](RESTRICOES.md) suspender a ficha, o atalho deixa de encaminhar e o servidor impede a criação de outro. O endereço oficial explica a suspensão. Retirar a restrição não desbloqueia a versão. É preciso revisar e publicar uma nova ficha compatível para reativar a entrega.

**Revogar domínio** invalida os atalhos, libera o nome e preserva os links oficiais e suas fichas. Para revogar também o acesso oficial, use a revogação da publicação. Um endereço já aberto, um PDF baixado ou uma cópia offline não podem ser recolhidos pelo DNS. Ao retirar o serviço do ar, revogue os atalhos e remova o CNAME antes de liberar a infraestrutura.

A exportação da conta inclui domínio, último estado, data de verificação e validade em `dominios.json`. Não inclui desafios, atalhos ou chaves privadas. A remoção da conta elimina os registros. A limpeza remove detalhes revogados após 30 dias.

## Testes

`node --test tests/domains.test.ts` usa o resolvedor e o certificado simulados, relógio controlado, duas contas e HTTP local. `npm run build && node tests/domains.mjs` percorre a configuração e a revogação em Chromium. Não foram provisionados domínios, certificados ou provedores externos nos testes.
