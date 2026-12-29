# Restrições do aluno

## Cadastrar e revisar

1. Em **Treinos**, confira o aluno selecionado e abra **Restrições**. Somente o titular da conta pode cadastrar, alterar e remover exclusões.
2. Escolha um exercício, equipamento ou família de movimento. Para uma família, selecione um dos exercícios e abra **Ver família** para conferir os movimentos abrangidos.
3. Se houver uma data de término, informe a **Validade**. A exclusão vale até o fim daquele dia no fuso exibido. Por exemplo, uma regra até 10 de junho em São Paulo continua ativa às 23h59 locais, mesmo que o servidor já esteja em 11 de junho. Sem data, a regra continua ativa até revisão.
4. Preencha **Motivo privado** somente se necessário e com autorização. Não copie informações de saúde para o título, as observações da ficha ou o pedido à IA. Esses textos têm outras finalidades. O sistema usa as exclusões explícitas e não deduz diagnóstico ou tratamento a partir de avaliações, texto livre ou fotos.
5. Selecione **Salvar exclusão**. Para revisar, use o lápis e **Salvar alterações**. Para retirar uma regra, use a lixeira e **Confirmar remoção**. Se outra aba alterou a lista, escolha **Recarregar restrições**, confira a versão mais recente e refaça a edição.

**Avise o aluno diretamente.** Uma cópia offline pode continuar aberta até a próxima consulta ao servidor. A suspensão não recolhe arquivos ou PDFs já baixados.

## Corrigir uma ficha

O filtro de exercício usa seu identificador. O de equipamento verifica o material principal e os apoios catalogados, como um banco. O de movimento usa as famílias cadastradas na biblioteca. Um exercício próprio sem família fica pendente enquanto houver exclusão de movimento. Equipamento classificado como **Outro** exige revisão se houver uma exclusão de equipamento.

A busca, a IA e as [substituições autorizadas](SUBSTITUICOES.md) aplicam as exclusões do aluno. Um pedido digitado ou ditado não pode liberar um exercício excluído. Se nenhum movimento atender aos critérios, reveja a seleção com o aluno. Em uma importação com exclusões ativas, associe cada linha a um exercício compatível da biblioteca ou ignore a linha. O arquivo permanece no navegador.

Treinos duplicados, modelos e rascunhos podem ter incompatibilidades. **Revise antes de publicar** identifica o exercício ou a alternativa em conflito. A troca sugerida indica o critério usado, como outra variação da mesma família ou o mesmo grupo muscular e categoria. A escolha é do profissional. A troca pela sugestão limpa a carga. Reveja repetições, orientações e carga. Se a linha tiver uma técnica vinculada, desfaça o vínculo antes da troca e ajuste a técnica depois.

A equipe recebe as incompatibilidades necessárias à ficha e à seleção permitida, sem anamnese, motivo ou validade. A permissão para publicar continua sendo conferida a cada tentativa. O servidor também confere as alternativas. Um vínculo de consulta não permite alterar o treino.

## Suspensão e envio parcial

Ao salvar, o servidor confere as publicações dos links do aluno, inclusive versões anteriores em uso. Se a versão atual for incompatível, o link fica suspenso e sai do [portal](PORTAL.md) junto com seu histórico. A suspensão alcança sessões anteriores desse link. Se apenas uma versão antiga for incompatível, a publicação atual permanece acessível. O conteúdo de cada publicação é preservado.

- **Para liberar**, corrija o treino e escolha **Publicar treino**. A versão compatível usa o mesmo endereço. Expirar ou retirar uma exclusão não reativa o link. Uma versão suspensa não pode ser restaurada por **Desfazer publicação**.
- **Para o aluno**, o player apresenta **Ficha suspensa** e orienta interromper o treino e procurar o personal. Ele consulta o servidor ao abrir, ao iniciar, ao voltar à aba, ao reconectar e durante a sessão visível com internet. Também confere a versão em andamento se o personal já tiver republicado a ficha.
- **Enviar registro parcial** envia as séries registradas antes do aviso. Se a conexão cair, reabra o mesmo link neste navegador. Uma sessão concluída offline e ainda não recebida também exige confirmação como parcial. Um lançamento manual não serve de registro parcial. Para não enviar, escolha **Não enviar este registro** e confirme o descarte das séries pendentes no aparelho.
- **Histórico** separa os registros parciais dos treinos concluídos. A ordem, as etapas e a alternativa são conferidas contra a versão iniciada. Reenviar o mesmo registro não o duplica. O parcial fica fora da consulta pública, da frequência, do volume e da sugestão de progressão. A execução offline impede confirmar o instante exato de cada série no servidor.
- **Revogar link** encerra o acesso e bloqueia também envios parciais. Se precisar receber o registro, combine o envio com o aluno antes da revogação. Uma nova publicação depois da revogação recebe outro endereço.

## Dados e verificação

O cofre das avaliações cifra a lista por conta, aluno e revisão. Guarde a chave em separado, conforme o [guia de operação](OPERACAO.md). O motivo e a anamnese ficam fora do link, do PDF, das sugestões e das métricas. A participação nas métricas do piloto mantém os sinais agregados existentes. O parcial não conta como sessão concluída.

A [exportação](PRIVACIDADE.md) inclui `restricoes.json`, o estado das publicações e os registros parciais no escopo solicitado. O ZIP contém dados pessoais em claro e exige armazenamento protegido. Regras vencidas permanecem disponíveis para revisão. Remova-as quando perderem a finalidade. Ao retirar a última, resta apenas o contador de revisão. Os marcadores de suspensão acompanham o histórico das versões. A exclusão do aluno ou da conta apaga os registros associados no banco. Antes de usar com alunos, confirme as autorizações e os prazos de retenção aplicáveis, inclusive para backups e cópias locais.

Para verificar localmente, execute `node --test tests/restrictions.test.ts` e `npm run build && node tests/restrictions.mjs`. Os testes usam dados fictícios, banco temporário, e-mail local e Chromium entre 320 e 1440 px. O teste de ditado simula a resposta do reconhecimento de voz e executa o seletor local de exercícios.
