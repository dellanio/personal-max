# Planos alimentares no portal

A área vem **desligada**. Esta entrega permite testar com documentos fictícios. Antes de usar dados reais, o titular precisa validar com o responsável jurídico e com profissional habilitado os requisitos do conselho, a verificação da identidade, a base legal para dados sensíveis, os termos da autorização, os prazos de guarda e o atendimento aos direitos do aluno. A autorização na tela registra uma escolha para esse vínculo. A análise jurídica e profissional continua pendente.

## Como funciona

1. O aluno entra no portal com o e-mail confirmado para o vínculo correto. O link individual do treino continua independente.
2. Em **Minha conta → Planos alimentares**, o profissional habilitado gera um código e entrega em particular o código e a referência à pessoa atendida. Cada código vale por 15 minutos, uma vez. Gerar outro invalida o anterior. O profissional vê as referências autorizadas, sem acesso à agenda, às fichas ou à lista de alunos de terceiros.
3. Em **Alimentação**, o aluno digita o código, compara a referência, confere nome, registro e datas e escolhe **Recusar vínculo** ou **Autorizar profissional**. A primeira consulta reserva o código para aquele vínculo do portal, mesmo que outro use o mesmo e-mail. A recusa consome o código. Há uma autorização ativa por vínculo.
4. O profissional atualiza os vínculos e confirma a referência diretamente com o aluno. Envia um PDF e indica as datas de início e fim, inclusive, em UTC. O prazo começa hoje ou depois e termina dentro da autorização. Só o autor envia, substitui ou retira. A substituição remove imediatamente o PDF anterior, inclusive quando a nova versão começa no futuro. A retirada mantém a autorização.
5. Apenas a sessão do aluno correspondente baixa o PDF vigente. **Exportar alimentação** gera um ZIP com o histórico disponível em `alimentacao.json` e, se houver, o `plano.pdf` vigente. **Revogar autorização** encerra o vínculo alimentar e apaga o PDF. Para autorizar de novo é preciso outro código. A revogação não remove cópias já baixadas. Guarde-as em local protegido.

O personal e a equipe não recebem acesso por serem responsáveis pelo treino. As exportações do editor não incluem os vínculos alimentares, o PDF ou a trilha. Se o titular da conta também for profissional habilitado, a exportação da própria conta inclui apenas a sua credencial em `credencial-alimentar.json` quanto a esta área.

Se uma consulta automática falhar por perda de conexão, o formulário fica indisponível. O navegador mantém a seleção do arquivo e as datas apenas na memória da aba. O formulário só reaparece com esses dados após confirmar a mesma conta, autorização e revisão. Perder o acesso, mudar a autorização ou a revisão e fechar a área descartam o rascunho. Nenhum arquivo é enviado automaticamente.

## Configuração do operador

Use uma instalação isolada, o portal com SMTP ativo, HTTPS, o cofre da instalação e o banco com acesso restrito. O profissional precisa de conta cadastrada e e-mail confirmado em **Minha conta → Privacidade e dados**. Confira fora do editor a identidade, o registro ativo no conselho competente e a correspondência com a conta verificada. Obtenha o UUID estável da conta pelo procedimento administrativo autorizado. O nome editável do perfil e a participação em um estúdio não concedem o papel.

O exemplo abaixo usa um UUID e dados fictícios. Não copie o registro de exemplo para um ambiente real. A lista fica no ambiente privado do servidor. Restrinja a leitura da configuração e nunca publique o arquivo de ambiente.

```dotenv
NUTRITION_ENABLED=1
NUTRITION_CLAMD_PORT=3310
NUTRITION_AUTHORS='[{"id":"00000000-0000-4000-8000-000000000001","name":"Pessoa Fictícia","registration":"CRN-3 99999","verifiedOn":"2026-12-01","validUntil":"2027-02-28"}]'
```

- `NUTRITION_ENABLED` habilita o fluxo apenas com o valor `1`. Confira a lista completa antes de reiniciar o servidor ou recriar o contêiner.
- `NUTRITION_AUTHORS` é uma lista JSON. Use um UUID e um registro únicos por profissional. O servidor trata letras maiúsculas e minúsculas no UUID como equivalentes. Repetir o mesmo UUID, mesmo com grafias ou registros diferentes, invalida a lista e pausa a entrega. Informe o registro no formato `CRN-3 12345` e as datas de verificação e fim da habilitação em `AAAA-MM-DD`. A validade operacional deve refletir a revisão manual programada. Não há consulta automática ao conselho. O servidor também exige o e-mail confirmado a cada leitura do papel.
- `NUTRITION_CLAMD_PORT` recebe somente uma porta TCP de 1 a 65535. O destino é sempre `127.0.0.1`. Em contêiner, o processo `clamd` precisa compartilhar o **mesmo namespace de rede** da aplicação. O Compose apenas repassa a configuração. Ele não instala nem publica o antivírus. Não exponha essa porta à rede. Configure o serviço para escutar em loopback, mantenha assinaturas atualizadas, use limites de fluxo e análise compatíveis com 5 MiB e desative a retenção de amostras. Valide o serviço real e o processo de atualização das assinaturas antes do piloto.

### Envio e varredura

O limite é **5 MiB** (5.242.880 bytes). A primeira versão aceita apenas PDF simples com até 30 páginas e tabela clássica de referências. O servidor verifica a estrutura, nomes PDF e páginas com PDF.js em uma thread de trabalho com limites de memória e tempo. Bloqueia formulários, anotações, anexos, ações ativas, scripts, criptografia de origem, revisões incrementais e dicionários comprimidos. Um arquivo legítimo que use esses recursos pode ser recusado. Gere uma cópia estática sem links nem recursos interativos e tente de novo.

O servidor envia os bytes em memória pelo protocolo local `INSTREAM` e exige a resposta limpa exata do ClamAV. Detecção, falha de conexão, porta ausente, resposta incompleta ou demora acima de 10 segundos bloqueiam a publicação. O envio não substitui o plano anterior quando falha. Há até dois envios simultâneos por processo. O servidor revalida a sessão profissional, a autorização, as datas e a revisão antes da gravação. Em conflito, atualize os vínculos e confira a versão antes de tentar de novo.

### Pausa e retomada

Defina `NUTRITION_ENABLED=0` e reinicie a aplicação para pausar a área. A opção desligada ignora a lista de profissionais e não gera aviso. Com `NUTRITION_ENABLED=1`, a ausência de `NUTRITION_AUTHORS`, um valor em branco ou uma lista inválida também causam uma pausa, com um alerta genérico no servidor. Mantenha o campo em branco quando a lista não estiver disponível.

A pausa preserva as autorizações e os PDFs ainda válidos. Ela bloqueia novas autorizações, envios e downloads de documentos. O aluno continua podendo revogar e exportar os metadados em ZIP, sem o PDF. O navegador confere a disponibilidade novamente antes de entregar uma resposta em trânsito. Os prazos de vigência e retenção continuam correndo. Revogação, vencimento e exclusão continuam apagando o conteúdo correspondente.

Para retomar, confira e restaure a lista válida com as mesmas credenciais, defina `NUTRITION_ENABLED=1` e reinicie todas as instâncias. Confira a leitura de um plano vigente em uma sessão de teste. Os códigos pendentes devem ser reemitidos. Para pausar apenas novos envios, deixe a porta do antivírus vazia e preserve a habilitação e a lista.

### Revogação e descadastramento

- Para retirar a habilitação, suspenda a entrada de novos pedidos durante a troca. Com `NUTRITION_ENABLED=1`, retire o UUID da lista JSON válida, reinicie todas as instâncias com a mesma configuração e confira a recusa da área profissional. A remoção ou alteração da credencial, o vencimento ou a perda da confirmação do e-mail encerram os vínculos correspondentes. Reabilitar o autor não restaura os planos revogados.
- **Com a área ligada, `NUTRITION_AUTHORS=[]` remove todos os profissionais e apaga todos os PDFs.** Use essa lista vazia explícita apenas quando a remoção for intencional. Oriente os alunos a exportar os arquivos antes de um descadastramento programado.
- A substituição ou remoção do acesso ao portal, a exclusão do aluno ou da conta responsável e a exclusão da conta de autoria removem os respectivos vínculos, versões, acessos e códigos associados por transação e chaves estrangeiras. Retire também o UUID desativado da configuração do operador.

## Proteção e retenção

| Registro            | Finalidade e prazo desta entrega                                                                                                                                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código e referência | O resumo do código, o autor e a referência vinculam a decisão à identidade apresentada. O código é de uso único e expira em 15 minutos. A referência aleatória permite confirmar o destinatário sem revelar o cadastro ao profissional.                                                                     |
| Autorização         | O vínculo do portal, a credencial verificada, a referência e as datas comprovam quem foi autorizado. Prazo de até 90 dias corridos, incluindo o dia da decisão, limitado pela habilitação. O encerramento e o motivo ficam por até 30 dias para conferência pelo aluno.                                     |
| PDF                 | O cofre cifra os bytes com AES-256-GCM e associa o conteúdo ao vínculo, autor, autorização e versão. O PDF só permanece enquanto necessário, até o vencimento, substituição, retirada, revogação ou exclusão.                                                                                               |
| Versões e acessos   | Guarde apenas número, vigência, datas, motivo de encerramento e entregas por download ou exportação. Esses dados permitem conferir a autoria e identificar o documento entregue. A versão encerrada permanece sem PDF por até 30 dias. Cada acesso fica por até 30 dias, limitado pela exclusão do vínculo. |

Cada consulta exige sessão válida e vínculo exato. O servidor usa respostas privadas sem cache para PDF e ZIP. Os arquivos e a trilha ficam fora do JSON de edição, das publicações e do armazenamento offline. O banco mantém os metadados em tabelas privadas. Proteja o volume e os backups, guarde a chave do cofre separadamente, limite acessos e aplique os prazos também a restaurações e cópias de segurança.

A limpeza ocorre na inicialização e a cada cinco minutos. O vencimento bloqueia a leitura imediatamente e a consulta do vínculo também limpa o PDF vencido. O histórico registra o vencimento à meia-noite UTC do dia seguinte ao último dia válido, inclusive após indisponibilidade ou substituição antes da próxima limpeza. O portal pode oferecer a exportação do histórico até o fim do prazo, mesmo com a área desligada.

Restrinja os registros do proxy. Não registre caminhos com identificadores, corpos, códigos, cookies, nomes de arquivos, dados de saúde ou conteúdo das fichas. Para acompanhamento técnico use somente contagens agregadas por resultado HTTP dos envios e leituras, sem identificadores pessoais.

## Verificação local

Com Node 24 e Chromium instalados, execute `node --test tests/nutrition.test.ts`, `npm run build` e `node tests/nutrition.mjs`. Os testes usam bancos temporários, SMTP local e um simulador local do protocolo do antivírus. Eles verificam o bloqueio por falha, o isolamento das contas e vínculos, a revogação durante o envio e o download, o cache, os arquivos exportados e a exclusão. O simulador testa o protocolo e não certifica o antivírus real.

### Ensaio com ClamAV

Execute também `NUTRITION_CLAMD_PORT=3310 npm run check:clamav` com uma instância atualizada de **teste** do `clamd` em `127.0.0.1`. Ajuste a porta conforme a instalação e reserve a porta 4164 para a API temporária. O comando precisa de Node 24, das dependências e do OpenSSL. Não instala o antivírus nem atualiza as bases.

O teste identifica a versão e a base pelo comando `VERSION`. Confira a data das assinaturas com o operador. O ensaio usa apenas contas e documentos fictícios, exige que o PDF de 30 páginas passe pela varredura real e que o de 31 páginas seja recusado. Confere o arquivo entregue ao aluno, a recusa para outro perfil, a substituição, o ZIP, a pausa e a retirada da autorização. A indisponibilidade é simulada removendo a porta na API de teste. O processo do antivírus continua em funcionamento.

Na instalação de homologação, repita a falha com o serviço de teste efetivamente indisponível. Confirme `503` no novo envio, acesso à versão anterior e recuperação após o retorno do scanner. Faça a pausa com o interruptor geral. Mantenha a lista de profissionais para retomar sem perda. Esse ensaio não valida identidade, registro, atribuições ou prazo jurídico.
