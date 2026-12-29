# PersonalMax 0.4 · Novos recursos e atualização

## Importar uma ficha em PDF

Abra **Importar planilha ou PDF**, escolha uma ficha de treino e confira a lista de linhas reconhecidas. No celular, toque em **Importar**. Teste com o [PDF de treino de exemplo](exemplos/treino.pdf).

- O navegador extrai o texto localmente com PDF.js. O arquivo pode ter até 5 MB, 20 páginas, 150 mil caracteres, 3 mil linhas de texto e 500 exercícios reconhecidos. O limite de cada ficha continua em 120 exercícios.
- São reconhecidas tabelas com títulos de coluna como Exercício, Séries, Repetições, Carga e Descanso, além de linhas compactas como “Rosca direta 3 x 12 7,5 kg 60 s”. Títulos como “Treino A - Braços” separam as fichas. Colunas desalinhadas ou documentos com várias tabelas lado a lado podem gerar uma leitura parcial. PDFs protegidos exigem uma cópia desbloqueada. A partir da 1.4, use a [leitura local por OCR](OCR.md) para páginas digitalizadas sem prescrições reconhecidas.
- **Ver todo o texto encontrado** permite comparar as linhas com o que foi reconhecido. Confira os nomes, a ordem, as séries e as unidades. Revise também as páginas sem exercícios. Observações livres ficam fora das fichas. Quando faltam valores, confira os padrões de 3 séries, 12 repetições e 60 segundos de descanso.
- **Revisar treinos** abre o mesmo editor de confirmação das planilhas. Corrija correspondências, adicione à semana e complete no editor o que ficou de fora. O arquivo e o texto bruto permanecem no navegador. Apenas os campos adicionados às fichas e os exercícios cadastrados são salvos. A publicação é manual.

[Exemplo da leitura no celular](exemplos/importar-pdf-mobile.png)

## Ditar um pedido

1. Em **Montar com IA**, clique em **Ditar pedido**. Use **Gravar** e autorize o microfone ou selecione um áudio curto. O microfone depende da permissão do navegador e de HTTPS ou localhost. A prévia incorporada pode restringir a gravação.
2. Fale por até 20 segundos. Por exemplo, “Quero um treino de pernas e glúteos para fazer em casa sem equipamentos”. Evite identificadores e dados de saúde. O botão de parar inicia a transcrição. Um arquivo de áudio deve ter até 5 MB e ser compatível com o decodificador do navegador.
3. Verifique a transcrição e corrija nomes, números e negações. Confirme objetivo, nível, equipamentos e exclusões pelos filtros. Selecione **Gerar rascunho** somente após conferir o texto.

O navegador converte o áudio para PCM mono de 16 kHz. A API autenticada processa-o em memória com [Whisper Base](../models/whisper-base/README.md). Ela não grava o áudio em disco nem o encaminha a um provedor externo. O servidor processa uma transcrição por vez. O texto é acrescentado ao campo do pedido, limitado a 400 caracteres. O assistente continua disponível por texto mesmo sem o modelo de voz. Em produção, impeça a captura do corpo das requisições em logs, proxies e ferramentas de monitoramento.

[Ditado no celular](exemplos/ditado-mobile.png)

## Avaliação por dobras cutâneas

Abra **Avaliação física**, escolha **Nova avaliação** e selecione **Composição corporal**. Mantenha o percentual informado para usar uma medição externa ou selecione o protocolo de três ou sete dobras. Informe a equação e a idade na data da coleta. Preencha em milímetros, com até uma casa decimal.

| Equação | Regiões medidas |
| --- | --- |
| Feminina, 3 dobras | Tricipital, supra-ilíaca e coxa |
| Masculina, 3 dobras | Peitoral, abdominal e coxa |
| Ambas, 7 dobras | Peitoral, axilar média, tricipital, subescapular, abdominal, supra-ilíaca e coxa |

A faixa operacional adotada é de 18 a 55 anos e de 1 a 80 mm por ponto. Valores fora da região decrescente da curva de densidade ou estimativas fora do intervalo aceito não são salvos. O servidor recalcula a estimativa e verifica a consistência com os dados enviados. A adequação do protocolo e a qualidade da coleta cabem ao profissional. Os resultados são estimativas descritivas.

As equações de densidade usam a soma das dobras e a idade. A conversão de Siri é 495 dividido pela densidade em g/cm³ menos 450. O percentual é arredondado a uma casa decimal. A tabela calcula diferenças a partir dos números exibidos. Variações de percentual de gordura estão em pontos percentuais. Quando os métodos registrados diferem, o relatório sinaliza essa diferença.

[Formulário de avaliação](exemplos/dobras.png) · [PDF comparativo](exemplos/relatorio-dobras.pdf)

Referências dos cálculos

- Jackson AS e Pollock ML. *Generalized equations for predicting body density of men*. British Journal of Nutrition, 1978, 40(3), 497–504.
- Jackson AS, Pollock ML e Ward A. *Generalized equations for predicting body density of women*. Medicine and Science in Sports and Exercise, 1980, 12(3), 175–181.
- Siri WE. *Body composition from fluid spaces and density: analysis of methods*. Techniques for Measuring Body Composition, 1961, 223–244.

## Fotos privadas

Salve a avaliação e abra **Fotos de evolução**. Selecione frente, perfil ou costas. Use imagens com roupa de treino, iluminação e enquadramento semelhantes. Confirme que já obteve autorização para o armazenamento. O sistema registra a confirmação do personal e a data. A confirmação não substitui a autorização do aluno nem a análise da base legal.

O limite é de uma foto por posição por avaliação. Use arquivos JPG, PNG ou WebP de até 6 MB e 30 megapixels. O servidor corrige a orientação, reduz o tamanho para até 1100 × 1400 e gera uma nova imagem WebP sem metadados. Nenhuma cópia original é gravada pelo aplicativo. Para ver duas datas, abra a avaliação mais recente e escolha uma anterior. Uma substituição invalida a versão anterior. Excluir uma avaliação apaga suas imagens, e excluir o aluno remove suas avaliações e fotos. Backups e arquivos baixados precisam de gestão própria.

As imagens não usam a pasta pública de mídia. A API exige sessão, conta, aluno, avaliação, posição e versão. A resposta impede armazenamento em cache. Fotos e anamnese ficam fora da IA, do link e dos PDFs. O relatório de avaliação contém dados pessoais, incluindo medidas e, quando aplicável, idade e equação. Controle o acesso às cópias baixadas.

## Atualização, chave e backups

1. Antes de migrar, pare a instância e faça cópia consistente do diretório de dados, inclusive arquivos auxiliares do SQLite e uploads. Guarde uma cópia da versão anterior junto ao respectivo backup. Valide a restauração em ambiente isolado.
2. Por padrão, a primeira inicialização cria uma chave aleatória de 32 bytes em `DATA_DIR/assessments.key`, com permissão 0600 em Linux. Para separar a chave dos dados, configure `ASSESSMENT_KEY_FILE` com um caminho absoluto privado fora da raiz web, em diretório existente e protegido. O processo precisa de acesso ao arquivo. Em uma instalação já iniciada, transfira a chave existente de forma segura antes de mudar o caminho.
3. Inicie uma instância com o diretório de dados persistente e a mesma chave. A migração automática protege em uma transação as avaliações antigas em texto, preservando identificadores, revisões e datas. Os registros das avaliações e os arquivos das fotos são criptografados com AES-256-GCM pelo módulo nativo do Node. A chave não faz parte do pacote. O servidor recusa iniciar com chave ausente ou incorreta depois da migração.
4. Faça backup da chave separado do banco em local restrito. **Sem essa chave não é possível recuperar o conteúdo protegido.** Restaure banco e chave correspondentes para recuperar a instalação. Para retornar à versão 0.3, restaure o backup pré-migração em uma pasta separada. Não abra o banco já migrado com o executável antigo.

A proteção cobre o conteúdo das avaliações e as fotos, incluindo a anamnese. Metadados de controle, cadastro, contatos, histórico de treinos e financeiro permanecem no esquema original. Uma invasão do servidor com acesso ao banco e à chave pode expor as informações. Cópias anteriores à migração podem conter texto legível. Antes de produção, revise autenticação, HTTPS, acesso administrativo, limites por conta, retenção, exclusão, privacidade, direitos dos titulares, criptografia dos backups e LGPD. Use apenas dados fictícios na demonstração.
