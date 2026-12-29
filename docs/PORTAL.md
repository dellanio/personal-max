# Portal individual do aluno

O portal reúne as fichas publicadas para um aluno de uma conta. Cada ficha continua abrindo no player habitual, com sua própria meta local e sua fila offline. Revogar o portal preserva esses links.

## Convidar e entrar

1. Entre como titular, escolha o aluno no editor e abra **Portal do aluno**. Preencha o endereço combinado em particular com ele e clique em **Gerar convite**. A demonstração não emite convites. O envio de códigos exige o [SMTP configurado](OPERACAO.md).
2. Confira o destinatário e envie o link por um canal privado. A tela mostra o segredo uma única vez. O convite vence em 24 horas. Se perder o endereço, gere outro e confirme a substituição.
3. O aluno abre o link, informa o mesmo e-mail e solicita o código de oito dígitos. O código vale por 15 minutos e admite cinco tentativas. A primeira confirmação consome o convite.
4. Depois da confirmação, o aluno pode salvar o endereço do portal nos favoritos. Em outro aparelho ou após sair, peça um novo código. Se o e-mail estiver em mais de um cadastro, use o link de acesso específico que o titular pode copiar no mesmo painel.
5. Em **Fichas**, abra um treino publicado. Em **Evolução**, confira os exercícios executados e os dias ativos. A meta semanal geral vem do personal. Duas sessões no mesmo dia contam uma vez. Interrupções e fichas revogadas ficam fora deste resumo.

## Revogar ou trocar o e-mail

O titular pode escolher **Revogar acesso** ou confirmar um novo convite para outro endereço. As duas ações invalidam imediatamente a versão anterior do vínculo e suas sessões no servidor. A tela do aluno consulta o servidor ao voltar à aba, ao tocar em atualizar e a cada 15 segundos enquanto visível. Ao sair em uma aba, outras abas do mesmo navegador recebem um aviso local quando há suporte a `BroadcastChannel`.

**Antes de revogar ou substituir um convite**, avise o aluno se ele precisar exportar informações. A operação apaga as permissões, preferências, inscrições, atividades do relógio, documentos alimentares e históricos privados desse vínculo, se existirem. Reenviar um convite para o mesmo e-mail também cria um novo vínculo. Pedir um novo código por e-mail para entrar no mesmo vínculo já confirmado conserva os dados.

Para retirar uma ficha específica, revogue o link pela área de publicações. Uma cópia offline aberta pode continuar visível até o aparelho voltar a se conectar. Em equipamento compartilhado, não salve treinos offline. Sair da conta do personal e sair do portal são operações independentes.

## Agenda e lembretes

O portal mostra até dez [aulas agendadas ou confirmadas](AGENDA.md), incluindo as que estão em andamento. O titular administra a agenda. A presença fica separada dos registros de treino.

Em **Lembretes**, escolha os eventos, o fuso local e o intervalo de silêncio. O lembrete de vencimento omite plano e valor. O [guia de lembretes](LEMBRETES.md) explica a diferença entre avisos internos e autorização de Web Push por aparelho. Encerrar a sessão remove as entregas desse dispositivo.

## Alimentação e relógio

Essas áreas só aparecem quando a instalação oferece a opção ou existem dados que o aluno precisa consultar, exportar ou remover.

- Em **Alimentação**, confira a referência do atendimento e o registro do profissional antes de autorizar. Só o aluno do vínculo confirmado pode obter o documento vigente. O [guia de alimentação](ALIMENTACAO.md) descreve os prazos, a exportação e a revogação.
- Em **Relógio**, teste duas sessões fictícias, escolha o fuso e confirme a associação com o treino correspondente. Se preferir, deixe a atividade separada. O [guia do simulador](RELOGIO.md) explica a exclusão dos registros da origem e o efeito sobre as associações.
- As escolhas são independentes. Encerrar a sessão fecha o acesso neste navegador. Revogar uma das permissões não desativa a outra.

## Privacidade e operação

- A sessão dura até sete dias e usa um cookie próprio HTTP-only, SameSite Strict e Secure em produção, restrito a `/api/portal`. O servidor guarda somente os resumos de convites e sessões. Códigos ficam em memória e são perdidos em uma reinicialização.
- O segredo inicial viaja no fragmento do endereço. A confirmação o substitui por um identificador sem poder de autenticação. O portal requer conexão. Não grava fichas, nome, e-mail ou evolução em armazenamento persistente do navegador. O cache de um treino individual existe no escopo do próprio link.
- A conta e o aluno delimitam todas as consultas. O portal exclui rascunhos, relatórios privados, respostas de esforço e desconforto, avaliações, telefone, valores e dados de pagamento.
- A limpeza roda ao iniciar, diariamente e na gestão do acesso. Sessões vencidas perdem validade no vencimento. Convites não confirmados ficam identificados como expirados por até sete dias após vencerem para facilitar a reemissão, depois entram na limpeza. Vínculos confirmados permanecem até revogação, troca de e-mail ou exclusão do aluno ou da conta.
- A exportação do titular inclui `portal.json` com e-mail, referência ao aluno e datas, sem códigos, cookies ou links. Para as permissões do piloto, use somente dados autorizados e revise os prazos de retenção antes de operar com alunos.

## Verificação local

Execute `node --test tests/portal.test.ts tests/privacy.test.ts tests/nutrition.test.ts tests/wearables.test.ts`. Após `npm run build`, execute `node tests/portal.mjs`, `node tests/nutrition.mjs` e `node tests/wearables.mjs`. Os testes usam bancos temporários, dois contextos de Chromium, um servidor de e-mail local com STARTTLS e dados fictícios.
