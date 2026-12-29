# Agenda de aulas

Em **Gestão → Agenda**, o titular escolhe o aluno, o professor, a data e a hora local, o fuso e a duração em minutos. Pode criar uma aula avulsa ou repetir semanalmente até uma data inclusiva, com no máximo 104 ocorrências e duração de 1 a 1.440 minutos por aula. O calendário mostra a data e a hora no fuso da aula. O portal exibe as dez próximas aulas agendadas ou confirmadas do vínculo ativo, incluindo uma aula em andamento. Recarregue a agenda para buscar as alterações imediatamente.

## Mudanças e conflitos

- A titularidade é conferida pela sessão. Para atribuir a aula a um membro da equipe, o convite tem de estar aceito e o papel deve permitir editar ou publicar para aquele aluno. O professor vê as próprias atribuições na agenda pessoal. A perda desse acesso cancela as atribuições em aberto e remove a visualização da equipe.
- O servidor converte o horário local com a base IANA e armazena instantes UTC em milissegundos, o fuso e a revisão de cada ocorrência. No horário de verão, horas inexistentes e ambíguas são recusadas. A recorrência preserva a hora local. A duração mede tempo decorrido.
- A reserva bloqueia gravações concorrentes na mesma transação em que verifica sobreposição por aluno da conta e professor, inclusive entre estúdios. Uma aula pode começar no minuto final da anterior. Se qualquer novo horário estiver ocupado, a série inteira fica como estava.
- **Esta aula e as próximas** usa a ordem atual das datas na série. A remarcação conserva a distância em dias, calculada no fuso da aula selecionada, e aplica a nova hora, fuso, duração e professor. Horários alterados aguardam nova confirmação. Cada gravação confere as revisões vistas ao abrir a janela. Se houver conflito, feche, atualize e confira antes de tentar de novo. Aulas canceladas ficam no histórico.
- Após o início, o titular pode marcar presença. Após o fim, pode registrar ou corrigir falta. A presença fica separada dos treinos concluídos e dos recordes.

## Proteção e operação

A agenda exige conexão. A consulta usa a sessão da conta ou do vínculo do portal. Não há acesso pelo link público da ficha. A saída de um dispositivo encerra a sessão do portal. Revogar o convite retira a consulta do aluno e mantém os compromissos do titular. Os lembretes devem conferir a situação e a revisão da ocorrência antes de cada despacho.

A exportação do aluno inclui apenas suas aulas em `agenda.json`. A da conta inclui também horários de trabalho atribuídos por terceiros em `agenda-professor.json`, sem nomes de alunos de outras contas. Excluir aluno ou titular remove os respectivos registros. A limpeza automática remove ocorrências encerradas há mais de 365 dias ao iniciar e diariamente. Confirmar esse prazo operacional antes do piloto.

## Validação local

Use `node --test tests/calendar.test.ts`, seguido de `npm run build && node tests/calendar.mjs`. Os testes usam professores e alunos fictícios, banco temporário e caixa de e-mail local. Em duas abas, tentam reservar o mesmo horário para alunos de mesmo nome. Uma aba recebe `200` e a outra, `409`. A agenda deve conservar uma única aula ligada ao aluno escolhido na aba vencedora. Cobrem também sobreposição, troca de professor, alteração concorrente de série, visibilidade, exportação, exclusão e interface por teclado.
