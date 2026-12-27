# PersonalMax 0.5 · Equipe, estúdios e acesso à conta

[Visão do responsável](exemplos/equipe.png) · [Permissões](exemplos/permissoes.png) · [Visão do professor no celular](exemplos/equipe-celular.png) · [Editor compartilhado](exemplos/ficha-compartilhada.png)

## Primeiro acesso e recuperação

O cadastro gera um **código de recuperação** iniciado por `PM-`. Guarde-o em um gerenciador de senhas. Ele aparece uma única vez. O servidor guarda apenas o resumo criptográfico do código.

- Se você já tinha conta antes da versão 0.5, entre com a senha e escolha **Minha conta → Segurança → Gerar novo código**. O mesmo caminho serve para substituir um código perdido. Confirme sua senha atual.
- Para trocar a senha, abra **Minha conta → Segurança → Alterar senha**.
- Se esqueceu a senha, abra **Minha conta → Entrar → Esqueci minha senha**. Informe o e-mail da conta, o código de recuperação e a nova senha duas vezes. Use pelo menos oito caracteres.
- Essas três operações geram um novo código e encerram todas as sessões anteriores. Guarde o novo código e descarte o anterior. As fichas, as publicações e os vínculos de equipe permanecem disponíveis.

**Na versão 0.6, há também recuperação por e-mail quando o endereço foi confirmado e o servidor SMTP está disponível.** Consulte o [guia de privacidade](PRIVACIDADE.md). O código de recuperação dá acesso à conta. Nunca o envie a colegas ou alunos. Ele é diferente do código de convite do estúdio e da chave usada pelo servidor para proteger avaliações.

## Criar um estúdio e convidar

1. Entre em uma conta cadastrada. A demonstração usa alunos fictícios e não admite convites.
2. Em **Gestão → Equipe**, selecione **Criar estúdio** e informe o nome. Cada conta pode administrar um estúdio e participar de outros como convidada. Renomear o estúdio não altera a marca das fichas.
3. Cadastre os alunos na sua conta. Abra **Convidar professor** e informe o e-mail que o professor usa no PersonalMax. Para cada aluno, escolha o acesso mínimo necessário. Os demais permanecem sem acesso, inclusive novos cadastros.
4. Clique em **Gerar convite**, copie o código e compartilhe-o diretamente com o professor em um canal privado. Os convites são manuais. O convite exige uma conta com o mesmo e-mail e o código válido. Como a confirmação de e-mail é opcional, confirme a identidade de quem recebe o código.
5. O convite expira após sete dias e só pode ser aceito uma vez. Se perder o código ou se o convite vencer, cancele-o pelo ícone de lixeira e gere outro. Para ver os aceites, clique em **Atualizar equipe**.

| Permissão | O que o professor pode fazer |
| --- | --- |
| Sem acesso | O aluno fica fora da lista do professor. |
| Consultar | Ler nome, objetivo, nível, semanas, treinos e orientações. |
| Editar | Também montar, duplicar e salvar treinos, incluir semanas e editar exercícios. |
| Editar e publicar | Também criar ou atualizar o link para o aluno após confirmar a ficha. |

Os professores convidados não recebem o telefone do aluno, o cadastro financeiro, o histórico de execução na área do responsável, as avaliações, a anamnese ou as fotos privadas. O responsável controla o cadastro de alunos, a marca, os modelos, os acessos, o histórico de versões, a restauração e a revogação de links. **Evite registrar informações clínicas ou dados de pagamento nas observações dos treinos.** Essas observações fazem parte da ficha compartilhada e publicada.

## Participar e montar um treino

1. Entre com o e-mail do convite ou crie uma conta com ele. Em **Gestão → Equipe → Usar convite**, cole o código e escolha **Entrar no estúdio**.
2. No cartão do estúdio, escolha um aluno. As fichas pessoais e as recebidas pelo estúdio ficam separadas.
3. Com permissão de edição, escolha semana e treino. Clique no nome do exercício para editar cadência e observações. A busca inclui o catálogo e os exercícios próprios já usados nas fichas desse aluno. Os recursos de importação, IA e avaliação permanecem na área do responsável.
4. Clique em **Salvar ficha** para gravar as mudanças de todas as semanas daquele aluno. O editor compartilhado permite descartar o rascunho antes de salvar. O editor pessoal continua com salvamento automático.
5. Com permissão para publicar, revise a ficha salva, clique em **Publicar** e confira o destinatário antes de confirmar. A publicação usa o nome e a marca configurados pelo responsável. Copie e envie o link pelo canal privado escolhido. Republicar preserva o endereço.

Se a ficha tiver mudado em outra sessão, o servidor recusa a gravação desatualizada. Anote as mudanças locais e reabra a ficha atual antes de reaplicá-las. No editor do responsável, a revisão é da conta inteira. Um aviso de conflito pode exigir recarregar a página. No editor compartilhado, a revisão é por aluno. O responsável vê as 20 edições e publicações mais recentes da equipe em **Atividade recente**.

## Alterar ou encerrar acessos

- Em **Permissões**, altere as opções por aluno. Para retirar todos os acessos, use a lixeira ao lado do professor. A saída voluntária fica em **Sair do estúdio**.
- A API valida o vínculo em cada solicitação. Conteúdo já visto ou copiado não pode ser recolhido. Ao excluir um aluno, o sistema remove as permissões e atividades correspondentes. Recriar o cadastro não restaura acessos antigos.
- Remover um professor preserva os treinos e os links já publicados. Quem tiver um link ainda poderá ler a ficha e o histórico público e registrar treinos. Se o link precisar ser substituído, o responsável deve usar **Histórico → Revogar** e publicar novamente. Cópias offline podem persistir até a reconexão.

## Instalações existentes

Faça backup consistente do SQLite, dos uploads e da chave de avaliações antes da atualização. Preserve `DATA_DIR` e `ASSESSMENT_KEY_FILE` ou a chave padrão. Execute a instalação e a compilação descritas no [README](../README.md), pare o processo anterior e inicie apenas uma instância da nova versão. A inicialização cria as tabelas de equipe e recuperação. Nenhum aluno é compartilhado automaticamente.

A prévia do ambiente exige acesso do proprietário. Para uso por outras pessoas, a instalação precisa de um endereço HTTPS acessível a elas e armazenamento persistente. A configuração atual usa uma instância de Node e SQLite. Os limites de tentativas de autenticação em memória são locais a essa instância. Revise controle de acesso, auditoria, retenção de dados, backups e requisitos da LGPD antes de usar dados reais.
