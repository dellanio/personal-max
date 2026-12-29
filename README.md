# PersonalMax 2.0

Aplicação web em português do Brasil para montar, entregar e acompanhar treinos. O fluxo principal é gratuito e sem anúncios. A instalação da página do aluno é opcional.

[Plano de produto](docs/PLANO.md) · [Pendências de homologação](docs/HOMOLOGACAO.md) · [Memória do projeto](.memory/README.md) · [Editor](docs/exemplos/desktop.png) · [Página do aluno](docs/exemplos/aluno.png) · [Descanso](docs/exemplos/timer.png) · [PDF de exemplo](docs/exemplos/treino.pdf)

## Biblioteca em revisão

O ambiente interno reúne **1.014 exercícios**. O lote F05 chega a 600 cadastros, com 400 vídeos e 200 pares de imagens. A [integração do TalkToFit](docs/biblioteca/TALKTOFIT.md) acrescenta **414 exercícios com 3D interativo**, cada um com dois modelos e duas imagens de apoio. Para experimentar, ative **3D** na biblioteca, procure por `ttf073` e escolha **Abrir 3D**.

Os dois lotes têm revisões independentes. O F05 inclui 330 novos cadastros e troca as fotos por vídeo em 60 exercícios anteriores. O filtro **Com vídeo** considera os vídeos gravados e as animações pré-renderizadas. O filtro **3D** seleciona os modelos que permitem girar a câmera.

Consulte o [guia da biblioteca](docs/BIBLIOTECA.md), a [fila de revisão](docs/superpowers/plans/2026-12-27-biblioteca-600.xlsx) e as [instruções para revisar o piloto e os lotes](docs/biblioteca/REVISAO.md). O uso com alunos depende de revisão profissional e de direitos. O catálogo compilado continua com 270 exercícios e 124 vídeos. **Não distribua a seleção inicial.** A [verificação B03](docs/BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial) exige comprovar os direitos ou substituir os 146 pares de fotos do Free Exercise DB.

## Novidades da versão 2.0

O [portal do aluno](docs/PORTAL.md) reúne as fichas, a agenda e a evolução. Duas áreas de teste opcionais ficam desligadas por padrão.

- Em **Alimentação**, o aluno autoriza um profissional com credencial verificada e consulta o [PDF vigente](docs/ALIMENTACAO.md). O envio exige validação do arquivo e varredura pelo ClamAV local. Cada autorização pode ser revogada. O personal não recebe acesso aos documentos pelo fato de prescrever treinos.
- Em **Relógio**, o aluno experimenta a [importação simulada de atividades](docs/RELOGIO.md), escolhe o fuso e confirma ou desfaz a associação com uma sessão. São atividades fictícias. Os registros de força, as cargas e os recordes permanecem intactos.

## Próxima etapa · Homologação e piloto

O [plano da rodada](docs/superpowers/plans/2026-12-29-homologacao-piloto.md) detalha as quatro verificações para abrir o piloto com 8 a 12 profissionais e as [oito decisões independentes](docs/HOMOLOGACAO.md#decis%C3%B5es-ainda-em-aberto). A equipe dispõe de um [roteiro de campo](docs/piloto/ROTEIRO.md) e de uma [planilha em branco](docs/superpowers/plans/2026-12-29-homologacao-piloto.xlsx). A [verificação técnica](docs/piloto/VERIFICACAO-TECNICA.md) reúne os ensaios que podem ser repetidos com dados fictícios. Mantenha os registros preenchidos em local privado.

## Novidades da versão 1.5

A [integração de pagamentos](docs/PAGAMENTOS.md) permite ensaiar assinaturas do PersonalMax e recebimentos diretos pelo profissional em contas separadas de teste da Stripe. O Pix e a baixa manual continuam disponíveis. O piloto gratuito continua independente da integração. A instalação padrão não movimenta dinheiro nem exige uma conta no provedor.

Em **Gestão → Minha marca**, o titular pode configurar um [domínio próprio](docs/DOMINIOS.md) para compartilhar atalhos de fichas. Cada atalho leva ao endereço oficial, que conserva o PDF, o histórico e o modo offline. O operador deve configurar o proxy, o DNS e os certificados antes do uso. As duas integrações começam desligadas.

## Novidades da versão 1.4

Em **Gestão → Agenda**, marque aulas avulsas ou semanais, confira o fuso local, altere uma ocorrência ou uma sequência e registre a presença. O portal mostra as próximas aulas. A reserva confere o professor e o aluno para evitar choques de horário. Consulte o [guia da agenda](docs/AGENDA.md).

O aluno escolhe os [lembretes de aulas e vencimentos](docs/LEMBRETES.md) no portal. Os dois canais começam desligados. Os avisos internos funcionam com a sessão do portal. O Web Push exige configuração no servidor e autorização por aparelho.

A [leitura de PDFs digitalizados](docs/OCR.md) reconhece páginas em português no próprio aparelho. Confira cada linha indicada antes de adicionar à semana. O arquivo e as imagens ficam no navegador. As restrições do aluno também valem para o resultado do OCR.

## Novidades da versão 1.3

Em **Treinos → Restrições**, o titular pode excluir exercícios, equipamentos e famílias de movimento por aluno. As regras valem para buscas, alternativas, IA, importação e publicação. O motivo é privado. O editor mostra conflitos e permite revisar as trocas.

Salvar uma exclusão suspende as fichas incompatíveis. Revise e publique uma nova versão para liberar o link. **Avise o aluno diretamente** se ele tiver uma cópia offline ou em PDF. O aplicativo interrompe a sessão ao receber a suspensão e permite enviar a parte executada, sem contar um treino completo. Consulte o [guia de restrições](docs/RESTRICOES.md).

## Novidades da versão 1.2

Em **Treinos → Opções da linha → Autorizar trocas**, defina até três alternativas por exercício simples. Cada opção guarda carga e repetições. Antes da primeira série, o aluno pode escolher uma delas, inclusive offline. A evolução mostra o movimento executado e a prescrição original. Consulte o [guia de substituições](docs/SUBSTITUICOES.md).

Em **Portal do aluno**, gere um convite pessoal com validade de 24 horas. O aluno confirma o e-mail para reunir as fichas ativas e consultar a evolução por dia. A sessão do portal é independente da conta do personal e dos links de treino. Consulte o [guia de acesso e revogação](docs/PORTAL.md) e a [configuração de e-mail](docs/OPERACAO.md).

## Novidades da versão 1.1

O editor agora oferece **bi-set, tri-set, supersérie, circuito e drop-set**. Na ficha, abra **Técnicas de intensidade** para escolher exercícios, voltas, pausas e reduções de carga. Confira a ordem em **Visualizar** ou no PDF. O aluno pode registrar cada etapa, desfazer e continuar sem internet.

[Guia das técnicas](docs/TECNICAS.md) · [Exemplo no editor](docs/exemplos/treino-tecnicas.png) · [Execução no celular](docs/exemplos/execucao-tecnica.png)

Em **Treinos → Opções de semana → Planejar ciclo**, use uma semana completa como base para criar de duas a oito novas semanas em rascunho. Confira os percentuais, a recuperação opcional e as cargas por exercício. O personal continua controlando a publicação de cada ficha.

[Guia de periodização](docs/PERIODIZACAO.md) · [Especificação das 13 entregas](docs/superpowers/specs/2026-12-27-personal-max-design.md) · [Plano de implementação](docs/superpowers/plans/2026-12-27-personal-max.md)

## Novidades da versão 1.0

Em **Gestão → Evolução**, o personal acompanha frequência, recordes, carga e volume por exercício. O painel destaca metas não atingidas, desconforto, dificuldade recorrente e estabilidade de carga e volume. A **Progressão com IA** usa sessões comparáveis do próprio aluno e explica quando há dados para avaliar um aumento. Cada ajuste depende da revisão e da publicação pelo profissional.

O aluno registra repetições realizadas, esforço percebido e dificuldade por série. Pode interromper o treino e enviar um relato de desconforto. Em **Minha evolução**, acompanha o calendário e a meta da ficha. A [biblioteca](docs/BIBLIOTECA.md) oferece 270 exercícios, 124 vídeos e orientações de execução e erros comuns.

[Guia de evolução](docs/EVOLUCAO.md) · [Painel do personal](docs/exemplos/evolucao-personal.png) · [Minha evolução](docs/exemplos/evolucao-aluno.png) · [Registro de esforço](docs/exemplos/esforco.png)

## Versão 0.9

A **Biblioteca** reúne 260 exercícios em oito categorias. Combine **Com vídeo**, categoria, músculo e equipamento. Na ficha do aluno, assista às demonstrações em silêncio ou alterne entre duas fotos. Em **Montar com IA**, use os novos objetivos Cardio, Funcional e Core.

[Guia e catálogo por categoria](docs/BIBLIOTECA.md) · [Filtros](docs/exemplos/biblioteca.png) · [Fotos na ficha](docs/exemplos/fotos-aluno.png)

## Versão 0.8

Em **Minha conta → Planos e uso → Visão geral → Fazer teste**, monte uma ficha de oito exercícios, confira o destinatário e simule a primeira série. Compare o tempo com a sua ferramenta habitual e baixe o resultado em CSV. A simulação fica separada das fichas reais. Compartilhar o resultado é opcional.

O servidor passou a entregar JavaScript e CSS compactados para navegadores compatíveis e a antecipar o carregamento da tela do aluno. O ensaio de abertura usa um link publicado em um banco temporário.

[Guia do teste e roteiro de entrevistas](docs/VALIDACAO.md) · [Editor](docs/exemplos/teste-montagem.png) · [No celular](docs/exemplos/teste-celular.png) · [Simulação do aluno](docs/exemplos/teste-aluno.png)

## Versão 0.7

O guia inicial acompanha a primeira publicação. Em **Minha conta → Planos e uso**, consulte a atividade dos alunos e teste os relatórios Profissional e Estúdio por 30 dias, sem cartão ou cobrança. A pesquisa de uso é opcional e começa desligada. A administração e a renovação manual dependem de configuração no servidor.

[Guia do piloto](docs/PILOTO.md) · [Primeiros passos](docs/exemplos/primeiros-passos.png) · [Planos](docs/exemplos/piloto-planos.png)

## Versão 0.6

Abra **Minha conta → Privacidade e dados** para exportar a conta ou os dados de um aluno, confirmar o e-mail ou encerrar a conta. A cópia em ZIP contém dados pessoais sem criptografia. Confira o escopo antes de compartilhar. Na ficha, **Privacidade** explica o uso dos dados e permite remover a cópia do aparelho após sincronizar.

[Guia de privacidade](docs/PRIVACIDADE.md) · [Painel](docs/exemplos/privacidade.png) · [Exportação](docs/exemplos/exportar.png) · [Ficha do aluno](docs/exemplos/privacidade-aluno.png)

A confirmação e a recuperação por e-mail dependem de um servidor SMTP. O código de recuperação do cadastro permanece disponível. Para instalar com Docker, configurar HTTPS, usar volumes persistentes ou restaurar um backup, consulte o [guia de operação](docs/OPERACAO.md). A prévia é privada. Faça backup do banco, da chave e dos uploads antes de atualizar.

## Versão 0.5

Em **Gestão → Equipe**, crie um estúdio, convide professores e defina quem pode consultar, editar ou publicar os treinos de cada aluno. Os convites são compartilhados manualmente. Acompanhe as alterações recentes e gerencie os acessos pelo mesmo painel.

**Guarde o código de recuperação mostrado no cadastro.** Se já tinha conta, gere o primeiro em **Minha conta → Segurança** com a senha atual. O [guia de equipe e acesso](docs/EQUIPE.md) explica como convidar, publicar, revogar permissões e recuperar a conta.

[Equipe](docs/exemplos/equipe.png) · [Permissões por aluno](docs/exemplos/permissoes.png) · [Editor compartilhado](docs/exemplos/ficha-compartilhada.png)

## Versão 0.4

Importe fichas em PDF com texto selecionável. Dite um pedido para o assistente e confira a transcrição antes de gerar o rascunho. Registre dobras cutâneas, compare fotos privadas de duas datas e exporte o relatório com o protocolo aplicado. O conteúdo das avaliações e fotos passa a ser criptografado no servidor.

**Ao atualizar de uma versão anterior, faça backup antes de iniciar.** Preserve a chave após a migração. Consulte o [guia de operação e privacidade](docs/AVALIACOES-E-IMPORTACAO.md) e o [relatório de sete dobras](docs/exemplos/relatorio-dobras.pdf).

## Montagem de treinos e avaliações

Abaixo do nome do aluno, **Importar planilha ou PDF** abre a revisão de arquivos Excel e CSV. **Montar com IA** prepara uma ficha a partir de texto e filtros. Os dois fluxos acrescentam rascunhos à semana sem publicar. **Avaliação física** registra medidas e anamnese, compara avaliações e exporta um PDF independente.

[Guia dos três recursos](docs/PRODUTIVIDADE.md) · [Modelo de Excel](public/modelo-treinos.xlsx) · [Relatório de exemplo](docs/exemplos/avaliacao.pdf)

## Gestão

Acesse **Gestão** para acompanhar alunos sem registro recente, ver vencimentos, preparar lembretes e registrar pagamentos em reais. Use **Minha marca** para personalizar a página do aluno e o PDF. Os novos recursos ficam disponíveis sem taxa nesta versão. O [guia de gestão](docs/GESTAO.md) detalha os fluxos, os limites e a atualização de instalações existentes.

## Obter o projeto

Para clonar pelo GitHub, instale [Git LFS](https://git-lfs.com/) e baixe os pesos dos modelos antes de compilar ou usar Docker. Se já recebeu o pacote completo com os arquivos ONNX, vá para a seção de execução.

```sh
git lfs install
git clone https://github.com/dellanio/personal-max.git
cd personal-max
git lfs pull
git lfs fsck
```

Os três arquivos ONNX ocupam aproximadamente 195 MB. As listas de integridade estão em `models/minilm/SHA256SUMS` e `models/whisper-base/SHA256SUMS`. O ZIP gerado automaticamente pelo GitHub pode conter apenas os ponteiros do Git LFS.

## Executar

**Use a seleção atual somente em ambiente isolado.** A [pendência B03](docs/BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial) impede distribuir o pacote ou dar acesso a alunos. Os arquivos em questão também fazem parte da compilação de produção e da imagem Docker.

Use Node.js 24 atualizado, npm, FFmpeg com H.264 e WebP e FFprobe disponíveis no PATH. A conversão de mídia usa FFmpeg. A auditoria e o build de produção conferem todos os vídeos com FFprobe e FFmpeg. O catálogo, o modelo de recomendação e o modelo de ditado em português já vêm no pacote. Mantenha `models/minilm/` e `models/whisper-base/` no servidor. A instalação abaixo usa os binários de CPU incluídos no ONNX Runtime e dispensa o download do CUDA. Não é necessário configurar chaves de API ou serviços externos.

```sh
ONNXRUNTIME_NODE_INSTALL=skip npm ci
npm run build
PM_BIND_HOST=127.0.0.1 npm start
```

Esse fluxo local, sem `NODE_ENV=production`, inclui as demonstrações em revisão. Use dados de teste. Para gerar o painel offline, execute `npm run library:review`.

Para testar a seleção de produção em ambiente isolado, use `npm run check:release`. O comando recompila e testa a seleção no navegador e na API. A [conferência de mídias](docs/piloto/VERIFICACAO-TECNICA.md#conferência-das-mídias-iniciais) com `npm run --silent check:pilot-media` sinaliza o bloqueio atual com código 2.

Após resolver B03 e obter autorização de abertura para a versão e o ambiente, siga o [guia de operação](docs/OPERACAO.md). A instalação direta usa `npm run build:release`, `NODE_ENV=production` e `PUBLIC_ORIGIN`. O Dockerfile já usa essa compilação. A aprovação dos lotes da expansão é independente dos direitos da seleção inicial.

No PowerShell, defina `$env:ONNXRUNTIME_NODE_INSTALL = "skip"` antes de `npm ci` e `$env:PM_BIND_HOST = "127.0.0.1"` antes de `npm start`.

Abra [localhost na porta 3000](http://localhost:3000). O exemplo restringe a API à própria máquina. Sem `PM_BIND_HOST`, o processo atende em todas as interfaces IPv4. A variável PORT altera a porta e DATA_DIR define onde gravar o SQLite e os uploads. Por padrão esses dados ficam em `data/`. Preserve a pasta entre reinicializações e faça cópia segura da chave de avaliações e relatos de esforço. Para produção, separe a chave do banco com `ASSESSMENT_KEY_FILE`. Use uma instância com disco persistente. Para desenvolvimento, mantenha a API na porta 3000 e execute `npm run dev` em outro terminal. O Vite encaminha API e uploads. Teste o modo offline com o build servido por `npm start`.

## Experimentar em cinco minutos

Use apenas dados fictícios no [ambiente local isolado](#executar). Faça os dois papéis na mesma máquina, sem enviar links ou arquivos a terceiros.

1. A área do personal abre uma demonstração isolada, com 12 alunos fictícios. Para ter uma conta com senha, clique no nome do personal, depois em **Criar conta gratuita**. A conta começa sem alunos e não importa a demonstração.
2. Selecione um aluno e edite a ficha. A busca da biblioteca aceita nomes alternativos e erros de digitação. Clique em **+** ou arraste o exercício. Clique no nome da linha para registrar cadência e instruções. A biblioteca também permite criar um exercício com mídia própria.
3. Clique no título para renomear o treino. Use o seletor de semana para duplicar a semana inteira. Abra **Modelos** para reaproveitar uma ficha. A estimativa de duração considera 45 segundos por série mais o descanso cadastrado, arredondando para cima em intervalos de cinco minutos.
4. **Visualizar** abre uma simulação sem registrar atividade. O ícone de documento baixa o PDF do rascunho. Em **Publicar treino**, confira o nome e confirme. Copie o link para testar em outra janela. Cada link corresponde a uma ficha de uma semana.
5. Abra o link em uma janela privada para simular o aluno. Ao tocar em **Iniciar treino**, ajuste a carga, conclua a primeira série e teste o cronômetro. A contagem usa um horário de término e sobrevive à troca de aba. O aviso por vibração depende do aparelho. O histórico recebe a sessão ao concluir todas as séries. Para lançar uma sessão passada, use **Registrar treino anterior** na página inicial da ficha. O lançamento usa as cargas prescritas.
6. No editor, abra **Histórico** para consultar registros ou gerenciar a publicação. Republicar preserva a URL. Desfazer restaura a versão imediatamente anterior ou desativa a primeira publicação. Revogar desativa o endereço e uma nova publicação gera outro token. Nenhuma dessas operações altera o rascunho.
7. Após concluir uma sessão pelo link, compare **Minha evolução** na janela privada com **Gestão → Evolução** na conta do personal. A [progressão de carga](docs/EVOLUCAO.md) requer pelo menos quatro dias com registros comparáveis.

O vencimento é um lembrete para o personal. Ele não interrompe o acesso do aluno. O sino aponta alertas ativos de acompanhamento e cobranças em atraso. Em telas pequenas, use a barra inferior para acessar alunos, modelos e biblioteca.

| Atalho no editor | Ação |
| --- | --- |
| / | Buscar exercício |
| Ctrl + K | Buscar aluno |
| Tab ou Shift + Tab | Avançar ou voltar nos campos |
| Enter em um campo da série | Abrir busca de nova linha |
| Enter na busca da biblioteca | Adicionar o primeiro resultado |
| Alt + D | Duplicar a linha ativa |
| Alt + ↑ ou ↓ | Mover a linha |
| Alt + T ou Alt + S | Duplicar treino ou semana |
| Alt + M | Abrir modelos |
| Ctrl + Z ou Ctrl + Y fora dos campos | Desfazer ou refazer no editor |
| ? | Ver ajuda |

## Arquitetura e limites

- **Interface** — React, TypeScript, Vite, ícones Lucide e fontes locais. O aluno recebe uma página separada do editor. O PDF usa jsPDF no navegador. O cliente espera ser servido na raiz do domínio.
- **API** — Node, Express, Zod, SQLite em WAL e sessões com cookie HttpOnly por 30 dias para o personal e sete dias para o portal. As senhas usam scrypt com sal aleatório. O editor envia o estado por conta com controle de revisão. Uma aba desatualizada precisa recarregar em caso de conflito. A API verifica o vínculo entre personal, aluno e ficha antes de publicar. As versões publicadas, sessões e registros ficam em tabelas separadas.
- **Link** — Funciona como credencial. Quem tiver a URL pode ver a ficha e seu histórico e registrar treinos. A API não expõe a lista de alunos ao portador do link. Use apenas canais privados. Revogar impede novos acessos ao servidor. Quando o navegador recebe a revogação, ele limpa o estado local da ficha. PDFs, arquivos já baixados e cópias offline não podem ser recolhidos remotamente.
- **Offline** — Requer HTTPS ou localhost, armazenamento disponível e uma primeira visita com rede. O service worker guarda a aplicação e as mídias da ficha progressivamente. O navegador pode descartar o cache. O progresso, a carga e a fila de sessões ficam no aparelho. Mantenha a página aberta ou reabra o link ao recuperar a conexão para sincronizar. Cada sessão tem um identificador único. O personal precisa de rede para salvar. Em aparelhos compartilhados, apague os dados do site após sincronizar.
- **Mídia** — Cada exercício tem vídeo local silencioso com miniatura ou duas posições em WebP. Créditos, adaptações e links das licenças em [creditos.txt](public/creditos.txt) e [retratos](docs/RETRATOS.md). Vídeos próprios aceitam MP4, WebM e MOV. O servidor aceita até 30 MB e mantém até 30 segundos sem áudio. A entrada JSON da API tem limite técnico de 8 MB e cada ficha admite até 120 exercícios.
- **Operação** — A prévia privada do ambiente depende da autenticação do proprietário. A distribuição permanece bloqueada em [B03](docs/BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial). O acesso externo exige autorização de abertura e uma instalação HTTPS homologada. Não use dados reais na demonstração. A recuperação aceita o código de uso único do cadastro ou um código enviado ao e-mail previamente confirmado, quando há SMTP. Antes da operação com clientes, revisar LGPD e termos, políticas de retenção e descarte dos arquivos enviados e sessões de demonstração, licenças, backups, limites de uso, isolamento do conversor de mídia, monitoramento e TLS. Excluir um aluno exige revogar os links ativos e apaga as fichas e registros do banco. A remoção dos arquivos de mídia órfãos exige uma política separada.

## Verificar

Os testes usam bancos temporários e portas locais definidas em cada arquivo de teste. Para o teste de e-mail local, instale o OpenSSL 3 no PATH. A automação usa Chromium local em `/usr/bin/chromium`. Defina CHROMIUM com o caminho do executável em outros sistemas.

```sh
npm run check
```

O comando audita a biblioteca 3D, compila o aplicativo, executa os testes do Node e percorre 24 roteiros no Chromium. As imagens e os PDFs de teste ficam em `test-results/`. Os [exemplos](docs/exemplos/) documentam algumas dessas telas.

| Área | Cobertura no navegador |
| --- | --- |
| Editor e biblioteca | Busca, modelos, mídia, IA, importação, OCR, avaliações, ciclos e técnicas de intensidade |
| Entrega | Publicação, PDF, marca própria, substituições, restrições, retomada offline, sincronização entre abas e evolução |
| Gestão | Cobranças, equipe, permissões, recuperação de acesso, privacidade, exportação, exclusão e pesquisa do piloto |
| Portal | Convite por SMTP local, revogação, agenda, lembretes e áreas privadas de alimentação e relógio |
| Integrações de teste | Pagamento e estorno simulados, atalhos de domínio, documentos fictícios e leitura de atividades sintéticas |

Para incluir a transcrição na automação, defina `TEST_VOICE` com o caminho de um áudio de teste e `TEST_MIC` com o caminho absoluto de um WAV para o dispositivo de áudio simulado do Chromium. Os testes opcionais esperam a palavra “pernas” no pedido em português e no microfone gravam cinco segundos.

`npm run check:release` também verifica a API de produção em HTTPS local com duas contas, alunos homônimos e um certificado temporário. Em seguida, execute `npm run check:upgrade` em um clone com histórico local desde a 1.1. O [ensaio de atualização](docs/HOMOLOGACAO.md#atualização-e-restauração) usa banco temporário, contas fictícias e o servidor SMTP local. As [validações de campo](docs/HOMOLOGACAO.md) com profissionais, aparelhos e provedores continuam pendentes.

Para medir a abertura da ficha de referência, execute `npm run opening -- --release` depois de `npm run check:release`, sem outros testes concorrentes. O [ensaio reproduzível](docs/VALIDACAO.md#ensaio-reproduzível-de-abertura) verifica a meta de dois segundos em rede simulada.
