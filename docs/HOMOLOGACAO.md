# Homologação do PersonalMax até a versão 2.0

O [plano por versão](superpowers/plans/2026-12-27-personal-max.md) distingue o que passou em testes locais do que ainda depende de avaliação humana ou de infraestrutura autorizada. Um commit na `main` não ativa um serviço externo nem autoriza o uso de dados reais.

O [plano de execução da rodada](superpowers/plans/2026-12-29-homologacao-piloto.md) separa as quatro verificações da base (B01 a B04) das oito decisões opcionais (H01 a H08). A [especificação](superpowers/specs/2026-12-29-homologacao-piloto-design.md) descreve os responsáveis, o que medir e quando interromper. Use o [roteiro de campo](piloto/ROTEIRO.md), a [ficha de evidência](piloto/REGISTRO.md) e uma cópia privada da [planilha em branco](superpowers/plans/2026-12-29-homologacao-piloto.xlsx).

**B03 bloqueia a abertura.** A licença dos dados do Free Exercise DB não comprova os direitos dos [146 pares de fotos](BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial). A seleção técnica continua disponível para verificação isolada. Não distribua o pacote enquanto essa pendência e os demais pareceres da base estiverem em aberto.

## O que pode entrar em cada ambiente

| Ambiente | Conteúdo e acesso |
| --- | --- |
| Desenvolvimento interno | 1.014 exercícios para inspeção. A biblioteca base com a expansão F05 soma 600 exercícios e 400 vídeos. Os outros 414 são interativos e têm revisão própria. Use cadastros fictícios. |
| Compilação para produção | Sem lotes aprovados, a seleção mantém 270 exercícios e 124 vídeos. Mídias históricas necessárias às fichas anteriores continuam disponíveis. O catálogo interativo fica fora. |
| Piloto com participantes | Requer aprovação operacional, de privacidade e de direitos. Comece com fichas fictícias. Habilite só as integrações autorizadas para o ensaio. |

## Ordem sugerida para o piloto

1. **Operação e privacidade.** O responsável pela instalação valida a [operação](OPERACAO.md), a [privacidade](PRIVACIDADE.md), o aviso ao participante e a retenção com o responsável jurídico. Conferir HTTPS, SMTP, proxy, monitoramento, espaço em disco, resposta a incidentes, cópia externa separada da chave e restauração isolada. Verificar que um link revogado e dados excluídos não voltam após uma restauração. Definir o canal de suporte e testar um pedido de exportação e exclusão.
2. **Treino e portal.** Com duas contas, dois alunos homônimos e fichas fictícias, publicar um treino com [substituições](SUBSTITUICOES.md), executar uma alternativa autorizada e retomar offline. Tentar uma opção de outra ficha. Conferir no histórico o exercício realizado. Testar nova [restrição](RESTRICOES.md), suspensão e republicação compatível. Reenviar e revogar o [convite](PORTAL.md), verificando o encerramento da sessão antiga. Confirmar que a ficha pública não dá acesso ao portal.
3. **Agenda e aparelhos.** Criar [reservas](AGENDA.md) simultâneas para a mesma vaga em duas abas. Apenas uma deve ser confirmada. Conferir remarcação, cancelamento e fuso. Homologar lembretes e leitura de PDF segundo o quadro abaixo.
4. **Pesquisa de campo.** A proposta do [piloto](PILOTO.md) é ouvir de 8 a 12 profissionais. Aplicar o [roteiro de montagem](VALIDACAO.md) com oito exercícios. Registrar tempos até a publicação e a primeira série, erros de destinatário, dificuldades de busca e conexão. Comparar a rotina habitual, entrevistar os participantes e avaliar o interesse nos relatórios e na renovação antes de definir preços. A pesquisa é opcional.
5. **Ampliação.** Liberar cada lote ou integração somente após a decisão específica. Manter os demais desativados. Repetir a verificação de privacidade e de funcionamento das fichas anteriores.

## Decisões ainda em aberto

| Entrega | Quem valida e o que registrar | Condição até a decisão |
| --- | --- | --- |
| H01 · [F05 · 390 demonstrações](biblioteca/REVISAO.md) | Profissional de educação física e responsável por direitos avaliam separadamente cada item dos três lotes. São 330 exercícios novos e 60 demonstrações de IDs existentes, com 276 vídeos adicionais no conjunto. Registrar os dois pareceres e repetir a auditoria após qualquer ajuste. | Manter os lotes em revisão. A meta de 600 exercícios e 400 vídeos depende da liberação dos três. |
| H02 · [414 exercícios 3D](biblioteca/TALKTOFIT.md) | Conferir, por movimento, execução, origem e permissão de distribuição dos ativos. Obter autorização específica e revisar a seleção de produção antes de qualquer liberação. | Manter o inventário independente em revisão. A aprovação de F05 não o libera. |
| H03 · [F08 · Web Push](LEMBRETES.md) | Operação e participantes autorizados verificam entrega, silêncio, duplicação, cancelamento e retirada da inscrição em cada navegador e aparelho do piloto. | Sem credenciais VAPID, usar avisos internos. |
| H04 · [F09 · OCR](OCR.md) | Profissionais testam PDFs autorizados em aparelho de entrada. Registrar tempo e memória, cancelamento, página ilegível, casas decimais e unidades. Comparar os valores importados com o original. | Exigir conferência de cada linha. Preservar o rascunho ao cancelar. |
| H05 · [F10 · Cobranças](PAGAMENTOS.md) | Titular decide contrato, preços, carência e cancelamento. No sandbox da Stripe, testar contas separadas, falha, cancelamento de tentativa recusada, renovação, disputa, estorno e eventos fora de ordem. Confirmar o estado no provedor. | Somente teste. O simulador local não comprova a aceitação das operações pela Stripe. Manter Pix manual. |
| H06 · [F11 · Domínio](DOMINIOS.md) | Operação testa um subdomínio autorizado, TXT, CNAME, certificado, SNI e isolamento de cache e cookies no proxy. Verificar suspensão por falha, revogação e acesso pelo endereço oficial. | Sem destino configurado, usar o endereço oficial. |
| H07 · [F12 · Alimentação](ALIMENTACAO.md) | Profissional habilitado e jurídico verificam identidade, registro, atribuições, autorização, prazos e base legal. Operação testa ClamAV local com PDF fictício e indisponibilidade do scanner. Conferir recusa, acesso privado, troca de versão, exportação e exclusão. | Desligado por padrão. Pausar com a opção geral. Uma lista vazia explícita de autores com a opção ligada remove as autorias e os PDFs. |
| H08 · [F13 · Relógios](RELOGIO.md) | Titular levanta aparelhos usados e avalia API oficial, permissões mínimas, custo, privacidade e revogação. Escolher o fabricante e validar um adaptador em ambiente autorizado antes de usar dados reais. | Somente simulador local opcional. A associação exige confirmação e não muda os registros de força. |

## Verificação técnica e reversão

Consulte a [verificação por frente](piloto/VERIFICACAO-TECNICA.md) para reproduzir os ensaios complementares, interpretar as falhas e identificar o que depende de aparelhos, profissionais ou infraestrutura autorizada.

Em uma cópia isolada, com Node 24 e os pré-requisitos do [projeto](../README.md), execute os comandos na ordem abaixo. O primeiro conjunto usa o catálogo interno. A verificação de produção recompila o pacote com a seleção permitida.

```sh
ONNXRUNTIME_NODE_INSTALL=skip npm ci
npm run check
npm run check:release
npm run check:upgrade
npm run opening -- --release
```

O teste de produção usa o OpenSSL 3, um proxy local com certificado efêmero e a API na porta 4158. Verifica HTTPS, saúde do banco, cookies, respostas privadas, entrega de código por STARTTLS e isolamento de contas com alunos homônimos. O teste usa uma caixa de e-mail local. Avalie a entregabilidade e os alertas do provedor na instalação autorizada.

Confira o resultado da seleção e a mediana das cinco aberturas. O limite de referência é de 2 segundos no cenário emulado. Registre separadamente o comportamento observado em aparelhos reais. Não distribua o pacote interno de revisão.

### Atualização e restauração

O comando `npm run check:upgrade` exige o histórico local das versões desde a 1.1, Git e OpenSSL no PATH, a porta 4156 livre e o pacote de produção compilado. Execute-o em um clone de teste isolado. Os códigos dos servidores de origem estão fixados em [tests/upgrade.mjs](../tests/upgrade.mjs). O ensaio usa as dependências instaladas e o catálogo de produção da versão de destino em todos os passos.

- Criar uma base 1.1 com uma ficha publicada, um registro de séries e uma avaliação cifrada. Atualizar diretamente para a versão atual. Repetir o percurso em outra base, passando pelas versões intermediárias, com convite ao portal e reserva de aula.
- Conferir em cada atualização o endereço e o conteúdo da ficha, a reentrega da mesma sessão, o registro cifrado, a exportação individual, a integridade e as chaves estrangeiras do SQLite.
- Com o serviço parado, [cifrar a cópia de teste](OPERACAO.md#ensaio-de-recuperação-com-dados-fictícios) com o SQLite, os arquivos auxiliares e os uploads. Manter as chaves separadas e o correio desligado na restauração. Conferir o conteúdo antes de iniciar o serviço.
- No percurso por etapas, excluir um aluno, revogar um link e o acesso ao portal e registrar uma nova sessão após a cópia. O ensaio identifica a cópia desatualizada, reaplica os eventos conhecidos e verifica o resultado após reiniciar. Devem permanecer a aula, a avaliação, o arquivo do aluno preservado e uma única ocorrência da sessão reenviada. O link revogado, o acesso anterior e a mídia removida precisam ficar indisponíveis.
- Repetir em infraestrutura autorizada o [procedimento de restauração da instalação](OPERACAO.md), incluindo mídia, armazenamento externo e permissões. O ensaio conhece os eventos porque ele mesmo os gerou. A instalação precisa de um registro independente das mudanças posteriores à cópia para permitir a reconciliação antes de reabrir o acesso.

### Evidências e reversão

Para cada ensaio, guarde em local restrito a versão ou commit, a data, o ambiente, o responsável, o resultado esperado, o observado e a decisão de liberar, repetir ou bloquear. Evite nomes de alunos, PDFs, endereços privados, códigos de convite e credenciais nas evidências.

Se houver acesso indevido, cobrança divergente ou conteúdo sem autorização, interrompa a distribuição afetada. Revogue os acessos aplicáveis, confira operações pendentes com o provedor e siga o guia da integração. Para voltar de versão, teste a compatibilidade do banco em cópia isolada, preserve os registros posteriores ao backup e confira revogações e exclusões antes de reabrir o acesso. Repita os testes das fichas já entregues e o teste de produção.
