# Verificação técnica do PersonalMax 2.0

[Guia de homologação](../HOMOLOGACAO.md) · [Plano da rodada](../superpowers/plans/2026-12-29-homologacao-piloto.md) · [Ficha de evidência em branco](REGISTRO.md)

A engenharia pode repetir os ensaios abaixo com dados fictícios. O titular decide sobre convites depois de receber os quatro pareceres da base na configuração do piloto. Mantenha os resultados individuais, arquivos de teste, endereços de acesso e cópias preenchidas fora do Git e da memória do projeto.

## Ordem de execução

Use um clone isolado, com histórico desde a 1.1 e os [pré-requisitos de instalação](../../README.md#obter-o-projeto). Registre a revisão e o ambiente na ficha privada. Confirme que a cópia tem os comandos de verificação abaixo. Se o código ou a configuração mudar, identifique a nova revisão e repita os cenários afetados.

**Isole também a rede.** O servidor iniciado diretamente escuta em todas as interfaces IPv4 por padrão. Para os ensaios diretos, use `PM_BIND_HOST=127.0.0.1 npm start`. Os testes que usam `tests/fixture.ts` já restringem a API à máquina local. As versões históricas da atualização ignoram essa opção. Bloqueie o acesso externo às portas de teste, inclusive à 4156 durante a restauração. Não encaminhe essas portas pelo proxy da instalação.

1. Confira `git status --short`, `git rev-parse HEAD` e `git lfs fsck`. Execute `sha256sum --check SHA256SUMS` dentro de `models/minilm` e de `models/whisper-base`.
2. Execute a [sequência de verificação](../HOMOLOGACAO.md#verifica%C3%A7%C3%A3o-t%C3%A9cnica-e-revers%C3%A3o) até `npm run check`. Ela cria a compilação interna de revisão, executa os testes e percorre as telas. Use essa compilação para os ensaios opcionais de navegador.
3. Rode os complementos abaixo em separado e registre as lacunas por frente. Use contas, fichas e documentos fictícios. A inspeção automática das mídias só cobre integridade e reprodução.
4. Rode `npm run check:release` e `npm run check:upgrade`, nessa ordem. Confira a [restauração cifrada](../OPERACAO.md#ensaio-de-recuperação-com-dados-fictícios) e os [sinais de operação](../OPERACAO.md#como-separar-falhas-de-serviço-e-de-espaço). Se voltar a compilar o catálogo interno, repita a sequência de produção.
5. Faça a [conferência de direitos](#conferência-das-mídias-iniciais). Registre o retorno separadamente. Um bloqueio em B03 impede a distribuição. A equipe ainda pode verificar o funcionamento em ambiente isolado com dados fictícios.
6. Execute `npm run check:journey` para [percorrer o caminho do aluno](#percurso-do-aluno-em-https) e a agenda com o pacote de produção.
7. Reserve a máquina para `npm run opening -- --release --profiles`. Confira `mode` igual a `production`, `fixture` igual a `field` e cinco leituras em cada [perfil emulado](../VALIDACAO.md#perfis-complementares). O comando sem `--profiles` executa só a referência.

## Quatro verificações da base

| Frente | O que o ensaio local consegue verificar | O que a equipe ainda precisa confirmar |
| --- | --- | --- |
| B01 · Pacote | O [ensaio de abertura](../../tests/opening.mjs) exige a ficha de campo com oito exercícios sem carga e usa o mesmo modo no servidor e no navegador. O pacote de produção deve conter 270 exercícios e 124 vídeos, sem lotes aprovados nem visualizador 3D. | Usar o mesmo commit, o mesmo pacote e a configuração examinada. Uma mediana acima de 2.000 ms exige investigar e repetir. |
| B02 · Operação | O [ensaio do portal via HTTPS](../../tests/productionPortal.mjs) usa certificado temporário e caixa SMTP local. A [restauração por etapas](../../tests/recovery.mjs) identifica uma cópia anterior à exclusão, às revogações e a uma nova sessão. A reaplicação dos eventos conhecidos deve conservar a reserva completa após reiniciar, o arquivo correto e uma só ocorrência da nova sessão. | Testar origem, proxy, entrega de e-mail, suporte, alertas e [recuperação](../OPERACAO.md) em infraestrutura autorizada. O teste local usa uma cópia cifrada temporária e eventos que ele mesmo gerou. A instalação exige cópia externa cifrada, chave separada e registro independente dos eventos posteriores. |
| B03 · Privacidade | O [teste da exportação integral](../../tests/privacy.test.ts) verifica as duas ordens de retirada. O [ensaio após restauração](../../tests/pilotRecovery.mjs) confere em três contas a saída da pesquisa, a retirada do resultado de montagem e o encerramento da conta. O [teste no navegador](../../tests/field.mjs) confere o descarte separado de CSV e nota de teste. | Validar os direitos das mídias, o [aviso](AVISO.md), as finalidades, os prazos e o canal de retirada. Recolher também as cópias locais autorizadas. |
| B04 · Treino e portal | Os testes verificam portais ativos de homônimos e a separação do histórico após renovar um convite. Cobrem também alternativa autorizada, recarga offline, reconexão, suspensão e envio parcial. A [agenda em duas abas](../../tests/calendar.mjs) exige uma única reserva para o aluno correto. | Repetir em aparelhos de entrada e na rede prevista. Registrar cinco aberturas por perfil e conferir o histórico após voltar à rede. |

### Conferência das mídias iniciais

Depois de `npm run check:release`, execute `npm run --silent check:pilot-media` na raiz do clone de teste. Redirecione a saída padrão para um arquivo JSON **novo**, com acesso restrito e fora do Git. O comando confere somente a seleção inicial da 2.0. Exige zero lotes, o catálogo e os créditos esperados, as somas SHA-256 de cada par ou vídeo e miniatura e o vínculo entre os retratos de demonstração e suas origens documentadas. A verificação é local e não baixa mídia.

- Código 1 indica falha técnica. Confira o pacote antes de usar o inventário.
- Código 2 indica que o inventário foi gerado e existe [bloqueio de direitos](../BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial). Preserve esse retorno no registro de B03. Não distribua o pacote.
- A situação `blocked` exige comprovação de direitos ou substituição. A situação `pending` exige o parecer do responsável. Nenhum retorno concede permissão de uso.

Confira a página de cada origem, autoria, licença específica, adaptações, autorizações de imagem, crédito e alcance do uso previsto. Para fotos, confira ambos os endereços. Marque separadamente os pares históricos com `historicalPair`. Registre a versão da fonte e a decisão por item na área privada. Em caso de mudança de seleção ou mídia, refaça a conferência e os ensaios afetados.

### Percurso do aluno em HTTPS

O [ensaio de treino e portal](../../tests/productionStudent.mjs) e o [ensaio de agenda](../../tests/calendar.mjs) usam as portas locais 4158 e 4010 em sequência. Cada um inicia seu próprio proxy HTTPS no endereço de loopback com certificado temporário. As contas e os códigos da caixa SMTP local são fictícios.

1. Verifique o histórico de dois alunos homônimos após renovar e revogar um convite. O link de treino continua independente da sessão do portal.
2. No perfil emulado de 360 × 740, complete a primeira linha sem rede. Na segunda, troque para uma alternativa autorizada antes da primeira série. Reabra a página durante a execução e com a sessão na fila. Ao reconectar deve haver uma única sessão com a alternativa no histórico correto.
3. Em outra tentativa offline, suspenda a versão em andamento. Confira a resposta 423 sem o motivo privado e a ausência de registro parcial antes da confirmação. Reenvie o parcial confirmado. A frequência precisa permanecer igual e o histórico deve ter só uma interrupção. Verifique a republicação no mesmo endereço e a recusa da versão anterior.
4. Na agenda, duas abas tentam reservar o mesmo horário. Confira uma reserva, um conflito, o fuso, a remarcação, o cancelamento e o vínculo do portal. Teste também as [condições físicas](ROTEIRO.md#aparelhos) quando a instalação estiver liberada para esse escopo.

## Complementos e limites

| Frente | Como repetir e interpretar |
| --- | --- |
| H01 · [Biblioteca F05](../biblioteca/REVISAO.md) | `npm run library:audit -- --candidate` confere o catálogo de trabalho. `npm run library:review` gera o kit privado para a revisão. A auditoria sem `--candidate` deve recusar os itens sem os dois pareceres. Na simulação de importação, omita `--apply`. |
| H02 · [TalkToFit](../biblioteca/TALKTOFIT.md) | `npm run motion:audit` e `node tests/motion.mjs` verificam o inventário e o uso do visualizador. Rode `npm run motion:render` sem `--write` para testar a renderização de todos os exercícios nos dois modelos. Confira também `ttf073` e a disponibilidade das duas imagens sem WebGL. A fila de 414 exercícios é independente da F05. |
| H03 · [Lembretes](../LEMBRETES.md) | `node --test tests/reminders.test.ts` usa um relógio controlado. Confira o silêncio às 22h e até as 6h59, o retorno às 7h, a janela de 60 minutos e o vencimento às 9h. O envio por provedor e o recebimento em aparelhos exigem ensaio próprio. |
| H04 · [Leitura de PDF](../OCR.md#ensaio-com-20-p%C3%A1ginas) | Compare `npm run check:ocr20` e `npm run check:ocr20 -- --compact`. Cada comando cancela e reinicia a leitura de um arquivo sintético. Confira o número de linhas, as páginas ausentes, o exercício selecionado e os valores originais. Mantenha digitação ou texto nativo revisado se houver divergência. |
| H05 · [Cobranças](../PAGAMENTOS.md) | `node --test tests/billing.test.ts` usa eventos locais, inclusive duplicados e atrasados, em contas distintas. A conciliação com o provedor depende do ambiente de testes autorizado e dos termos comerciais. |
| H06 · [Domínio](../DOMINIOS.md) | `node --test tests/domains.test.ts` verifica ativação, suspensão e revogação com dependências simuladas. Repita a conferência de DNS, TLS, SNI e isolamento no proxy do subdomínio autorizado. |
| H07 · [PDF privado](../ALIMENTACAO.md#ensaio-com-clamav) | Use `npm run check:clamav` com a porta do antivírus local de teste configurada. O ensaio geral usa um simulador. A habilitação profissional, o consentimento e os prazos dependem dos responsáveis. |
| H08 · [Relógio](../RELOGIO.md) | `node --test tests/wearables.test.ts` verifica a origem simulada, o fuso, as permissões e as associações. Antes de escolher um fabricante, levante os aparelhos, as condições da API, os custos e como revogar o acesso. |

## Limites observados no laboratório

- **OCR em linhas compactas.** A leitura pode identificar todas as páginas e ainda omitir exercícios quando confunde a unidade da carga ou do descanso. A prévia indica os números afetados. Compare o documento inteiro antes de prosseguir. Uma leitura em tabela com cabeçalhos claros pode dar um resultado diferente com os mesmos valores.
- **Ditado.** A voz sintetizada e a forma de captura podem alterar a transcrição. Confira e edite o pedido antes de gerar uma sugestão. O teste opcional com arquivo e microfone confere uma palavra de controle. Avalie a qualidade com gravações autorizadas antes de depender do ditado.
- **Coleta.** Na [planilha em branco](../superpowers/plans/2026-12-29-homologacao-piloto.xlsx), teste os quatro casos da tarefa 5 do plano em uma cópia descartável. Mantenha os tempos emulados fora da aba **Aparelhos** e os casos fictícios fora da coleta. Sem uma rodada autorizada, não há base para inferir preferência, economia de tempo ou receita.
