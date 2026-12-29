# PersonalMax 0.8 · Instalação e operação

A aplicação usa uma instância Node.js com SQLite em disco persistente. Os modelos de IA ficam no servidor. O Docker Compose expõe o serviço apenas no endereço local da máquina. A configuração abaixo prepara a aplicação para um proxy HTTPS.

## Subir uma instalação nova

**A distribuição da seleção inicial está bloqueada em [B03](#catálogo-de-produção).** Para conferir a configuração atual, use um ambiente de teste isolado com dados fictícios e proxy restrito à equipe autorizada. Não exponha o serviço a terceiros. A abertura depende da resolução dos direitos das mídias e da [decisão do titular](HOMOLOGACAO.md).

1. Instale Docker com BuildKit e Compose. Extraia o projeto em uma pasta privada. Se clonou o repositório, [baixe os modelos com Git LFS](../README.md#obter-o-projeto) antes da compilação.
2. Crie `.env` a partir de `.env.example`, preserve arquivos já existentes e restrinja o acesso. Defina `PUBLIC_ORIGIN` com a origem HTTPS real, sem caminho ou barra final. Exemplo de valor válido para documentação — `https://treinos.example.com`.
3. Na pasta do projeto, valide, compile e inicie o serviço.

```sh
docker compose config --quiet
docker compose up --build -d
docker compose ps
curl --fail http://127.0.0.1:3000/api/health
```

4. Configure o proxy no mesmo servidor. Encaminhe o domínio na raiz para `127.0.0.1:3000`, preserve a origem da requisição, redirecione HTTP para HTTPS e não armazene respostas privadas em cache. Limite tentativas de autenticação e volumes de requisições no proxy. [Configure o IP do proxy para o portal](#códigos-do-portal-atrás-do-proxy). Para uploads, permita o corpo multipart de 30 MB mais o cabeçalho. Evite registrar caminhos completos de links de treino, cookies, senhas, códigos, corpo das solicitações e dados clínicos.
5. Teste com contas fictícias de responsável e professor. Valide o domínio no celular, publicação, entrega de e-mail, revogação, reabertura sem rede e restauração de uma cópia. A resposta `{"ok":true}` de `/api/health` confirma que a API encontrou a linha de controle no SQLite. Uma falha na consulta ou uma linha ausente gera HTTP 503 com `{"ok":false}`. Ela não mede entregabilidade de e-mail, espaço em disco nem disponibilidade do proxy.

A imagem usa Node 24, FFmpeg estático e o usuário sem privilégios `node`. O Compose mantém o sistema de arquivos raiz em modo de leitura, com volumes separados para `/data` e `/keys`. A origem declarada deve coincidir com o domínio usado no navegador. O modo de produção exige HTTPS, emite cookies Secure e aplica HSTS. Uma instalação direta pode usar o fluxo do [README](../README.md) com as mesmas variáveis, um supervisor de processos e proxy. Para múltiplas réplicas, revise primeiro a arquitetura do banco, sessões e limites de tentativas.

Nas instalações de produção, execute `npm run build:release` antes de iniciar a API ou refaça a imagem Docker. O build gera `dist/student.html` com os arquivos essenciais da tela do aluno e versões compactadas de JS e CSS. Se o proxy tiver cache de arquivos estáticos, respeite o cabeçalho `Vary: Accept-Encoding`. Mantenha as rotas de ficha e API fora do cache compartilhado. A nova tabela de resultados começa vazia.

### Códigos do portal atrás do proxy

O servidor limita `POST /api/portal/code` a dez pedidos por minuto por e-mail e por IP. Em produção, limite também essa rota na entrada por IP de origem e mantenha a porta do Node inacessível ao público.

1. No proxy HTTPS que recebe a conexão do cliente, **substitua** qualquer `X-Real-IP` recebido pelo IP da conexão, em formato canônico e sem porta. No Nginx, use `proxy_set_header X-Real-IP $remote_addr;` na configuração de encaminhamento. Nunca copie nem acrescente valores enviados pelo cliente. A aplicação ignora `X-Forwarded-For`.
2. Defina `PORTAL_PROXY_IP` com o IP exato da conexão do proxy imediato **como visto pelo Node**. No Compose, pode ser o endereço da ponte Docker. Verifique a rede da instalação e restrinja o acesso para que somente esse proxy possa usar a origem configurada. Recrie o serviço após alterar a variável. Revalide o IP se a rede mudar.
3. Teste com dados fictícios. O 11º pedido do mesmo IP em um minuto deve retornar 429 mesmo mudando o e-mail. Outro cliente, com outro e-mail e IP, deve conseguir solicitar o código. O limite por e-mail vale entre redes.

Sem a variável, ou quando a conexão vem de outro IP, vale o endereço da conexão direta. Atrás de um proxy sem configuração isso compartilha a cota entre todos os clientes. Se o proxy configurado não enviar um único IP válido, a solicitação retorna 503.

## Catálogo de produção

**Atenção à distribuição.** O [bloqueio das fotos de origem externa](BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial) impede compartilhar a seleção inicial. A compilação técnica ainda inclui os arquivos. Mantenha o ambiente de verificação isolado e confira a [frente B03](piloto/VERIFICACAO-TECNICA.md#conferência-das-mídias-iniciais) antes de conceder acesso.

O processo de produção usa o mesmo catálogo compilado que a interface. Preserve o diretório `dist/.vite/` ao copiar o build. Se faltar o arquivo de seleção da biblioteca, a inicialização com `NODE_ENV=production` é interrompida. Refaça o build na raiz com as dependências de desenvolvimento, FFmpeg e FFprobe disponíveis.

A compilação valida a integridade dos arquivos e inclui os lotes completos em ordem de aprovação. O histórico da 1.1 fica disponível para as fichas antigas. O [procedimento de revisão](biblioteca/REVISAO.md) descreve como tratar mudanças de conteúdo e autorizações. Execute `npm run check:release` para verificar a seleção, as URLs, os créditos e a API em uma base temporária. Essa verificação requer Chromium.

Use dados e diretórios separados para testar o catálogo de candidatos. O comando `npm run check` refaz o build de teste em `dist/` quando `NODE_ENV` está ausente. Gere o build de produção por último e confira a seleção antes de qualquer decisão de distribuição.

### Disponibilidade das mídias

Em produção, a tabela SQLite `library_history` registra o ID, a versão e a soma de verificação das mídias já servidas. A inicialização recusa um pacote menor que remova IDs, volte a uma versão anterior de mídia ou altere um arquivo mantendo a mesma URL. Preserve a tabela nos backups e confira a versão do pacote se o serviço recusar a atualização.

Para retirar um movimento da expansão, siga as [instruções de suspensão e correção](biblioteca/REVISAO.md) na última versão aprovada. Confira as URLs removidas, os links anteriores e a abertura de pelo menos uma ficha de teste. Invalide cópias externas de arquivos retirados no proxy ou CDN, se houver. O aplicativo remove os arquivos retirados do cache de fichas quando o novo serviço de cache é ativado no aparelho. Um dispositivo desconectado pode continuar com uma cópia até a próxima conexão e atualização.

## Configuração

| Variável | Valor esperado |
| --- | --- |
| `NODE_ENV` | `production` na imagem. Na execução local de desenvolvimento, pode ficar ausente |
| `PM_BIND_HOST` | Na execução direta, `127.0.0.1` restringe a API à máquina do proxy. O padrão `0.0.0.0` mantém a escuta nas interfaces IPv4. No Compose, mantenha esse padrão dentro do contêiner e exponha somente a porta local do host. |
| `PUBLIC_ORIGIN` | Origem HTTPS obrigatória no modo de produção |
| `PORTAL_PROXY_IP` | IP exato do proxy imediato que substitui `X-Real-IP`. Deixe vazio em acesso direto |
| `DATA_DIR` | Banco SQLite e diretório `uploads`. O padrão local é `data` |
| `ASSESSMENT_KEY_FILE` | Arquivo de 32 bytes que protege avaliações e fotos. O padrão local é `data/assessments.key` |
| `PILOT_ADMIN_IDS` | UUIDs administrativos separados por vírgula. Vazio desativa a administração e os pedidos de renovação do [piloto](PILOTO.md) |
| `SMTP_HOST`, `SMTP_FROM` | Servidor de entrega e endereço do remetente, sem nome de exibição |
| `SMTP_PORT` | 587 por padrão com STARTTLS obrigatório. A porta 465 usa TLS implícito |
| `SMTP_USER`, `SMTP_PASSWORD` | Configure ambos quando o servidor exigir autenticação |

Para desativar o e-mail, deixe todas as variáveis SMTP vazias. Em produção, use credenciais restritas, gerenciador de segredos e remetente autorizado. Revise SPF, DKIM, DMARC e o tratamento de mensagens devolvidas. O ambiente de teste usa um receptor SMTP efêmero na interface local com STARTTLS. Ele não comprova a entrega de um provedor externo.

### Como separar falhas de serviço e de espaço

No host de operação, com Node 24 e o código da instalação, defina `PUBLIC_ORIGIN` com a origem HTTPS exata, `DATA_DIR` com o caminho local montado para os dados e `PM_MIN_FREE_MIB` com o mínimo de MiB livres definido pela operação (inteiro positivo). Execute `npm run --silent check:operations` uma vez por verificação. Basta permissão de consulta ao sistema de arquivos. O teste não lê o conteúdo do banco ou dos uploads.

| Sinal | O que o comando confere | Quando investigar |
| --- | --- | --- |
| `health` | GET de `/api/health` em até 5 s, com certificado confiável, HTTP 200, HSTS ativo, `no-store` e somente `{"ok":true}` em JSON | `failed` em erro, redirecionamento ou resposta inesperada. `invalid` se a origem for inválida ou se a validação TLS estiver desativada. |
| `storage` | Espaço disponível ao processo nos volumes de `personal.sqlite` e `uploads` | `low` se qualquer volume estiver abaixo do limite, `unknown` se a medição falhar ou `invalid` se faltar configuração válida. |

A saída contém apenas os dois sinais. O código de saída é 0 para dois sinais `ok`, 1 para problema de HTTPS ou serviço, 2 para espaço ou medição e 3 para ambos. Trate configuração inválida ou leitura ausente como falha de supervisão.

Encaminhe cada sinal ao monitoramento da instalação. Em teste isolado, eleve o limite **só para uma chamada** para verificar o alerta de disco. Para o alerta de serviço, use uma interrupção controlada da instância descartável. Confira com o suporte o recebimento de cada alerta e da recuperação. O comando por si só não envia notificações nem comprova o acesso a partir da rede do aluno.

## Atualização, backup e restauração

- Antes de atualizar, suspenda as gravações e pare a instância. No Compose, use `docker compose stop`. Preserve os volumes, o nome do projeto e a configuração de rede. Não use a opção de excluir volumes.
- Copie o diretório de dados completo com o processo parado. Inclua SQLite, arquivos auxiliares presentes e uploads. Copie a chave correspondente separadamente e mantenha os backups criptografados com acesso restrito. A chave é necessária para abrir avaliações e fotos. Perder a chave pode tornar esses dados irrecuperáveis.
- Para migrar uma instalação direta, restaure os dados no volume de dados e a chave em `/keys/assessments.key` antes da primeira inicialização com o banco existente. Restrinja a leitura dos arquivos ao usuário do serviço. Mantenha o domínio para preservar os links dos alunos.
- A inicialização cria tabelas adicionais de confirmação de e-mail e vínculo de mídias. Contas existentes começam com e-mail pendente de confirmação. A atualização preserva as credenciais, os vínculos e as versões publicadas. Em caso de retorno à versão anterior, restaure o backup correspondente em ambiente separado.
- Faça um ensaio periódico de restauração em rede isolada com envio de e-mail desativado. Confira o banco com `PRAGMA integrity_check` e `PRAGMA foreign_key_check`, abra uma avaliação e valide a leitura de mídia, uma publicação e as permissões. Confira as exclusões e revogações posteriores à data do backup antes de reabrir o acesso.

Monitore espaço disponível, memória durante exportações e inferência local, falhas de conversão e volume de sessões de demonstração. Proteja o disco e restrinja as conexões externas do processo ao necessário para operar. Planeje a retenção de logs, backups, sessões e mídias antigas sem referência. A [lista de cuidados de privacidade](PRIVACIDADE.md) complementa o roteiro.

### Ensaio de recuperação com dados fictícios

Depois de `npm run check:release`, siga os [pré-requisitos da atualização](HOMOLOGACAO.md#atualização-e-restauração). Por padrão, `npm run check:upgrade` usa armazenamento temporário no clone isolado. Para ensaiar outro volume, defina `PM_TEST_BACKUP_DIR` com o caminho absoluto de uma pasta existente, privada e gravável, montada para esse teste. Confirme a montagem e o destino antes de rodar. Um caminho válido por si só não comprova que o volume é externo. Não indique pastas de produção, de chaves ou de dados reais.

O ensaio usa apenas dados que ele mesmo cria. Com a instância parada, grava em uma subpasta exclusiva uma cópia cifrada com OpenSSL 3 (CMS, AES-256-GCM). A chave temporária da cópia e a chave das avaliações ficam separadas do arquivo no host de teste. O ensaio lê o arquivo de volta, decifra, compara o SHA-256 com o do conteúdo original e restaura em pasta nova. A conferência inclui a integridade e as chaves estrangeiras antes de reiniciar. Ao terminar, o ensaio remove seus arquivos. Se o processo for interrompido à força, confira a limpeza dos resíduos nos dois locais.

O tempo em ms vai do início da leitura para recuperação até a última conferência, incluindo a reconciliação no percurso por etapas. É uma medida de laboratório com uma base pequena. Para o parecer operacional, cronometre também a detecção, a localização das chaves, a disponibilidade da cópia externa e o retorno seguro do serviço na instalação autorizada. Confira em separado o registro de exclusões, revogações e sessões posteriores. Uma divergência impede a reabertura.

## Agenda, Web Push e OCR

- A [agenda](AGENDA.md) usa os fusos IANA do ambiente. Mantenha o relógio do servidor sincronizado. Confira as reservas de duas contas ao restaurar o banco.
- Os [lembretes](LEMBRETES.md) funcionam no portal com autorização do aluno. Para Web Push, configure as três variáveis VAPID do servidor, proteja a chave privada e teste primeiro com inscrições fictícias. Sem credenciais, o canal externo permanece desligado. Antes de habilitá-lo no piloto, confirme permissão, silêncio e retirada da inscrição em dispositivos compatíveis.
- O [OCR](OCR.md) usa o worker e os arquivos de idioma da própria instalação. Preserve os cabeçalhos de segurança dos scripts e o suporte ao WebAssembly no worker. Avalie o limite de memória em aparelho de entrada antes de liberar para o piloto.

## Pagamentos de teste e atalhos de domínio

- Para [pagamentos de teste](PAGAMENTOS.md), use uma instalação isolada com a API oficial da Stripe em modo de teste. As assinaturas da plataforma e os recebimentos conectados têm destinos de eventos e segredos distintos. Preserve o corpo bruto no proxy. Confirme no sandbox as transições de falha, cancelamento, renovação, disputa e estorno antes de aprovar a operação. Nenhuma chave de produção é aceita.
- Para [domínio próprio](DOMINIOS.md), habilite apenas o destino operado pela equipe. Preserve o Host e valide o SNI. O domínio de entrega serve somente atalhos de ficha. A área do titular, o portal, os eventos de pagamento e os recursos offline ficam no endereço oficial. Revogue os atalhos e confira o acesso oficial antes de desativar a configuração e remover os registros DNS.

## Contadores técnicos opcionais da API

Com `OPERATIONAL_METRICS=1`, cada processo escreve um resumo JSON na saída padrão a cada hora completa de execução. Por padrão os contadores ficam desligados. O serviço registra apenas quantas respostas da API terminaram com sucesso ou redirecionamento (`completed`), com código 4xx (`clientError`), com código 5xx (`serverError`) ou foram interrompidas antes de terminar (`interrupted`). A verificação de saúde, as páginas e os arquivos estáticos ficam de fora.

O resumo da instalação inteira não contém caminhos, horários individuais, identificadores, endereços de rede, dados de saúde, conteúdo de fichas ou credenciais. Janelas com menos de dez respostas são descartadas. Os totais ficam na memória até o fechamento da hora ou a reinicialização. Não representam pessoas únicas nem permitem separar a atividade de um aluno. A opção é independente da [pesquisa voluntária](PILOTO.md). Verifique a finalidade, quem pode ler os logs e o prazo de retenção dos registros da infraestrutura antes de habilitar.

## Módulos opcionais do portal

Mantenha o [envio de planos alimentares](ALIMENTACAO.md) e o [simulador de relógio](RELOGIO.md) desligados ao iniciar uma instalação. Para testar, use dados fictícios e confira o [roteiro de homologação](HOMOLOGACAO.md). O Compose lê as variáveis de exemplo. Ele não instala o scanner nem registra aplicativos em fabricantes.

- O envio exige habilitação verificada, e-mail confirmado, autorização do aluno, PDF passivo e varredura local com resultado limpo. Desligar a opção geral pausa a entrega. A lista explícita `[]` com a opção ligada remove todas as autorias e seus PDFs. Confira os efeitos antes de mudar a lista.
- O relógio utiliza uma única origem simulada. Desligar o simulador impede novas autorizações e importações. Quem já importou dados pode exportá-los e removê-los.
- Preserve o banco e sua chave em cópias separadas, com acesso restrito. Em uma restauração isolada, valide leitura, autorização e revogação com registros de teste. Reaplique as exclusões ocorridas depois da cópia antes de voltar a servir o portal.
