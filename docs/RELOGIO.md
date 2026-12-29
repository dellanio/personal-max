# Relógio no portal do aluno · protótipo da 2.0

O protótipo acompanha atividades de uma única origem simulada. Ele roda no servidor do PersonalMax, sem rede externa, em uma instalação de teste. Não há conta de fabricante, relógio físico ou sincronização automática. Mantenha `WEARABLES_SIMULATOR` vazio fora desse ambiente.

## Experimentar com um aluno fictício

1. Defina `WEARABLES_SIMULATOR=1`, reinicie o serviço e entre no [portal](PORTAL.md) com o vínculo de teste confirmado. Abra **Relógio**.
2. Confira o fuso, leia a permissão, marque a caixa e escolha **Autorizar simulador**. Ela permite ler uma origem por 30 dias. É possível desistir sem importar.
3. Escolha **Sincronizar atividades**. A primeira leitura traz uma caminhada e uma corrida. A origem devolve uma atividade repetida na segunda página de propósito. A próxima sincronização deve informar que não há novidades.
4. Em **Revisar atividades**, confira o horário local e a duração. Se uma sessão concluída no mesmo dia corresponder à atividade, selecione-a e confirme. **Manter separada** dispensa a sugestão. É possível desfazer ambas as escolhas. A data sozinha nunca confirma um treino.
5. Use **Exportar dados do relógio** para obter o JSON individual. Mantenha a área aberta até concluir. Antes de salvar, o portal reconfirma o vínculo do aluno e a autorização do relógio. Sair da área ou trocar o vínculo ou a autorização cancela a entrega pendente. Proteja o arquivo no aparelho. **Desvincular relógio → Desvincular e apagar** encerra a autorização e remove os dados dessa origem, inclusive associações. Uma resposta atrasada não pode recriá-los. O arquivo já salvo continua no dispositivo.

A atividade importada não cria exercícios, séries, cargas, frequência nem recordes. Uma sessão aceita no máximo uma associação. O dia local e o fuso da importação são preservados ao renovar a permissão. Os títulos das sessões removidas ou suspensas deixam de aparecer nas sugestões e na exportação. Se uma gravação conflitar com outra aba, atualize a tela antes de tentar novamente.

## Privacidade e retenção

- Cada vínculo do portal é independente. O aluno pode ler, revisar, exportar e excluir apenas suas atividades. A área do personal, seu arquivo de gestão, os links públicos e as fichas offline não recebem a atividade. Revogar o acesso do aluno, apagá-lo ou excluir a conta também exclui os registros associados.
- A origem só informa identificador externo, início com fuso, duração em segundos e modalidade. O banco guarda a autorização, o cursor e os registros separados dos treinos. O segredo do simulador, o cursor e os dados da atividade ficam cifrados com a chave da instalação. O identificador de deduplicação combina vínculo, origem e identificador externo. O cliente não recebe credenciais. Nenhuma localização ou medição de saúde é solicitada.
- A origem é verificada antes de cada lote e o servidor reconfere a sessão, a permissão e a revisão antes de gravar. Ao vencer a permissão ou receber uma recusa, o acesso à origem para de imediato. O segredo é eliminado na limpeza. É possível renovar, exportar ou remover durante até 30 dias após o encerramento. O prazo máximo de cada atividade é 365 dias após a importação. A limpeza roda no início do serviço, diariamente e nas consultas do painel. Aplicam-se também os prazos das cópias de segurança da instalação.
- Desative a variável e reinicie para impedir novas autorizações e leituras da origem. Quem já concedeu permissão mantém o acesso à exportação e à exclusão dos registros existentes pelo portal.

## Decisão de plataforma e homologação

A decisão desta versão é validar primeiro a associação manual com uma fonte sintética. A escolha do fabricante permanece aberta até levantar os aparelhos dos participantes, disponibilidade da API web oficial, escopos mínimos, política de revogação e exclusão, custos e condições de privacidade. Registrar a decisão do titular antes de cadastrar um aplicativo ou usar dados reais. Se a plataforma exigir acesso nativo, estimar um aplicativo complementar separadamente.

Uma futura origem terá de validar a identidade da conta na renovação, proteger e renovar credenciais conforme o provedor e confirmar a revogação remota, inclusive em falhas de rede. Não reutilizar a autorização nem os identificadores do simulador. Ensaiar primeiro em ambiente de teste do fabricante com dados fictícios.

## Verificação local

Use `node --test tests/wearables.test.ts` e, após o build, `node tests/wearables.mjs`. A suíte exercita a virada de dia, reenvio, permissões separadas, encerramento de sessão, associação concorrente, exportação, exclusão durante a leitura, desligamento e uso por teclado de 320 a 1440 px.
