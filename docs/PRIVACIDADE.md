# PersonalMax 1.0 · Privacidade e dados

[Visão geral](exemplos/privacidade.png) · [Celular](exemplos/privacidade-celular.png) · [Exportação](exemplos/exportar.png) · [Visão do aluno](exemplos/privacidade-aluno.png)

Em **Minha conta → Privacidade e dados**, o responsável pode consultar os totais da conta, baixar dados, confirmar o e-mail ou encerrar a conta. A demonstração usa dados fictícios e oferece acesso ao cadastro e à entrada. Evite dados reais na demonstração.

O teste de montagem usa uma ficha fictícia. Para apagar o último resultado compartilhado, abra **Minha conta → Planos e uso → Visão geral → Apagar resultado**. Esse controle é independente da pesquisa de uso na aba Planos. A exclusão da conta remove ambos do banco ativo.

## Participação na homologação

Prepare o [aviso da rodada e a verificação de retirada](piloto/AVISO.md) com o responsável por privacidade. Os controles da pesquisa e do teste de montagem são independentes. A entrevista e a permissão para manter anotações e arquivos locais exigem escolhas separadas. A planilha da equipe e os arquivos baixados ficam fora da exclusão automática do aplicativo.

## Atender ao pedido de um aluno

1. Confirme a identidade do solicitante por um canal conhecido. Se houver homônimos, confira o cadastro e a posição do aluno na lista.
2. Abra **Exportar dados** e escolha o aluno. O formulário começa sem destinatário. **Conta inteira** reúne informações de outras pessoas e deve ficar com o responsável.
3. Marque as mídias enviadas e as fotos de evolução somente quando forem pertinentes ao pedido e houver autorização. As duas opções começam desmarcadas.
4. Confirme a senha atual, baixe o ZIP e confira os arquivos. O ZIP contém dados pessoais sem criptografia. Proteja a cópia, restrinja o acesso, entregue-a por canal seguro e elimine cópias de trabalho após a entrega.
5. Para corrigir dados, use **Editar aluno**, o editor ou **Avaliação física**. A ficha publicada é uma versão separada. Revise o rascunho e publique novamente se a mudança precisar aparecer no link.
6. Para excluir o cadastro, confirme os requisitos de retenção e revogue os links ativos no histórico de cada treino. Em **Editar aluno → Excluir aluno**, confirme a exclusão. O servidor remove avaliações, fotos privadas, cobranças, histórico, aulas, acesso ao portal, preferências e inscrições de lembretes, permissões e a foto atual do cadastro quando ela não tem outros usos.

## O que há no ZIP

| Arquivo ou pasta | Conteúdo |
| --- | --- |
| `exportacao.json` | Data, escopo, totais, opções e lista de mídias indisponíveis |
| `aluno.json` | Apenas na cópia individual. Cadastro selecionado, semanas, treinos e cobranças |
| `agenda.json` | Horários, fusos, recorrências, estados e revisões das aulas do aluno selecionado ou de todos os alunos próprios |
| `agenda-professor.json` | Apenas na cópia da conta. Início, fim, fuso e estado das aulas atribuídas a você em outros estúdios, sem identificação dos alunos |
| `portal.json` | E-mail do vínculo do aluno, criação, verificação e vencimento do acesso |
| `lembretes.json` | Preferências dos vínculos, fuso, silêncio, quantidade de aparelhos e registros de entrega disponíveis, sem endereços ou chaves de Web Push |
| `restricoes.json` | Restrições de exercícios cadastradas para os alunos incluídos na cópia |
| `conta.json` e `equipe.json` | Apenas na cópia da conta. Perfil, configurações, financeiro, alunos próprios, modelos e vínculos de equipe |
| `piloto.json` | Apenas na cópia da conta. Plano, histórico, preferência do guia, participação, resposta, marcações da [pesquisa opcional](PILOTO.md) e último resultado voluntário do [teste de montagem](VALIDACAO.md) |
| `exercicios.json` | Referências para interpretar os identificadores dos exercícios |
| `publicacoes/` e `links-ativos.json` | Versões publicadas e identificação das fichas ativas, sem os códigos que dão acesso aos links |
| `sessoes/` | Sessões e interrupções sincronizadas, com os relatos opcionais de esforço, dificuldade e desconforto em texto legível |
| `avaliacoes/` | Histórico de medidas e anamnese. Os metadados incluem datas de autorização das fotos. As imagens WebP dependem da opção de fotos privadas |
| `uploads/` | Arquivos enviados, quando selecionados. A cópia individual inclui a imagem de perfil atual e as mídias associadas aos exercícios daquele aluno |

As pastas sem registros podem faltar. Os arquivos JSON usam UTF-8. As cobranças estão em centavos de real. Senhas, segredos de autenticação, códigos de convite, códigos de recuperação e chaves do servidor ficam fora da cópia. A área recebida de outro estúdio continua sob a responsabilidade de quem administra aquele estúdio. A exportação é limitada a 96 MB de conteúdo por solicitação. Para acervos maiores, exporte por aluno ou desmarque as mídias. O ZIP de privacidade serve para consulta e portabilidade. A restauração da instalação exige o backup operacional.

## Acesso e recuperação

Em **Confirmar e-mail**, solicite o código de oito dígitos e digite-o na mesma conta. A confirmação é opcional. Depois dela, **Entrar → Esqueci minha senha → Recuperar por e-mail** permite trocar a senha usando outro código enviado ao endereço confirmado. O sistema envia uma resposta genérica à solicitação de recuperação para preservar a privacidade dos cadastros.

O código enviado por e-mail vale por 15 minutos. Há cinco tentativas por código e intervalo de um minuto para reenvio. A emissão de um novo código para a mesma finalidade invalida o anterior. A reinicialização do servidor invalida os códigos temporários. A troca de senha encerra as sessões anteriores e gera um novo código permanente de uso único, iniciado por `PM-`.

Sem SMTP configurado, guarde o código `PM-` mostrado no cadastro ou gere um novo em **Minha conta → Segurança**. Sem a senha, esse código ou um e-mail previamente confirmado com envio disponível, a recuperação automática fica indisponível. Convites de equipe continuam manuais.

## Encerrar uma conta

Confira o resumo antes de confirmar. A exclusão exige o e-mail da conta, a senha atual e o aceite explícito. Se os totais ou a revisão da conta mudarem, reabra o painel para conferir a nova confirmação. O resumo inclui todas as aulas da sua agenda e as aulas em aberto atribuídas a você em outros estúdios. O servidor remove a conta, as sessões, os dados do estúdio, os convites, os vínculos com outros estúdios e os registros próprios. Os links ficam inativos. A agenda própria e os acessos ao portal dos seus alunos são excluídos, com preferências, inscrições e registros de entrega de lembretes. Nos outros estúdios, as aulas agendadas ou confirmadas atribuídas a você que ainda não terminaram são canceladas. Os treinos e o histórico desses estúdios são preservados.

Os arquivos vinculados exclusivamente à conta deixam de ser servidos e são removidos após a transação. Uma falha de remoção física fica pendente para nova tentativa ao iniciar o servidor. Na atualização, mídias antigas são vinculadas pelos campos de mídia dos cadastros e das publicações. Arquivos antigos que perderam todas as referências não podem ser atribuídos automaticamente e exigem revisão operacional. Um backup antigo pode conter dados já excluídos. Mantenha uma política de retenção e reconcilie as exclusões antes de colocar uma restauração em serviço.

## Permissões do portal

O portal oferece exportações privadas separadas. As atividades importadas, suas associações, as autorizações alimentares, os documentos e a trilha de acesso ficam fora do arquivo do responsável pelos treinos e das fichas públicas. O titular deve avisar o aluno antes de remover ou substituir o vínculo, mesmo quando o e-mail permanece igual. A troca e a revogação do acesso ao portal, a exclusão do aluno ou o encerramento da conta responsável excluem os dados privados daquele vínculo no banco ativo.

- O aluno pode [exportar os dados do relógio](RELOGIO.md) em JSON e remover todas as atividades da origem. A autorização dura 30 dias. O fuso e o horário da atividade permanecem separados de qualquer série de força.
- A [exportação de alimentação](ALIMENTACAO.md) do aluno inclui o histórico ainda disponível e o PDF vigente quando a entrega é permitida. O ZIP da conta de um profissional habilitado inclui a própria credencial em `credencial-alimentar.json`. O resumo de exclusão confere as autorizações e os documentos de sua autoria. Excluir a conta do autor retira os documentos. A área pode ser suspensa sem apagar os arquivos dentro do prazo de guarda.
- Aplicam-se os prazos de retenção e as instruções de exclusão dos guias de cada área. Arquivos já baixados e cópias de segurança seguem ciclos próprios. Proteja os dispositivos e reconcilie exclusões em toda restauração.

## Dados de operação comercial

- A conta inteira contém `dominios.json` com o nome, estado e datas, `recebimento-teste.json` com o estado da conta de recebimento e `pagamentos-teste.json` com os pedidos. A exportação por aluno inclui apenas os pedidos daquele aluno. O ZIP omite códigos de DNS, atalhos, credenciais e identificadores da Stripe.
- Ao excluir a conta, confira os totais de pedidos, perfis de recebimento, registros de domínio e atalhos. Esses registros são apagados no PersonalMax. Encerre assinaturas e operações no ambiente de teste do provedor e remova os registros DNS antes de encerrar a instalação. A exclusão local não encerra contratos externos.

## Na página do aluno

O link permite abrir a ficha, consultar o histórico de sessões concluídas e registrar treinos. O servidor não devolve interrupções nem relatos de esforço, dificuldade e desconforto pelo link. Esses relatos ficam no navegador durante o registro e até a sincronização. O servidor os cifra com a chave das avaliações. Consulte o [guia de evolução](EVOLUCAO.md). Em **Privacidade**, o aluno encontra as finalidades do armazenamento no navegador e o nome do profissional a quem solicitar acesso, correção ou exclusão. **Remover cópia deste aparelho** limpa o armazenamento local da ficha e o cache específico do link neste navegador. Feche as outras abas do treino primeiro. Sincronize as sessões pendentes antes de limpar o aparelho. Abrir o link novamente pode recriar a cópia. Downloads, histórico de navegação, outros dispositivos e registros do servidor permanecem separados.

Durante uma gravação, a aba pode manter um rascunho temporário no `sessionStorage` com as séries, trocas, pausas e relatos em edição. Isso permite recuperar a etapa se você recarregar a página antes de ela ser salva. A aba descarta o rascunho após a gravação, em caso de conflito ou quando ele deixa de corresponder à sessão. Se faltar espaço, mantenha a página aberta e sincronize antes de fechar.

Quando há suporte a Web Locks e IndexedDB, o navegador mantém em `personalmax-copy` apenas um identificador aleatório por cópia e o número da última gravação. Esses dois valores ajudam as abas a reconhecer uma leitura atrasada. A remoção da cópia também exclui esse contador quando o armazenamento está disponível. Para limpar todos os registros locais de uma instalação, encerre as abas e apague os dados do site depois de sincronizar.

## Antes de operar com dados reais

Esses controles apoiam o atendimento de solicitações de titulares. A adequação à LGPD depende também da operação. Defina e documente finalidades, bases legais para dados comuns e sensíveis, papéis das partes, canal de atendimento, prazos, descarte, consentimentos aplicáveis, contratos com fornecedores, controle de acesso e resposta a incidentes. Revise os textos com assessoria jurídica e valide os procedimentos com a equipe.
