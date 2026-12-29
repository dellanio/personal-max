# Importar uma ficha digitalizada

1. No editor, abra **Importar planilha ou PDF** e selecione o arquivo. O limite é de 5 MB e 20 páginas. A primeira leitura usa o texto já presente no PDF.
2. Se uma página não tiver uma prescrição reconhecível, a opção **Ler páginas digitalizadas** aparece com a numeração original. Selecione só as páginas que contêm treinos e escolha **Ler páginas com OCR**. O reconhecimento em português acontece neste aparelho.
3. Acompanhe a página em processamento. **Cancelar leitura** mantém a prévia anterior. Você pode retomar com o mesmo documento ou trocar o arquivo.
4. Confira as linhas reconhecidas, inclusive a grafia dos exercícios, o separador decimal, as unidades, as colunas e as páginas sem resultado. Texto ilegível pode ser ignorado. Use arquivos nítidos. O mecanismo tenta corrigir uma leve inclinação.
5. Em **Revisar treinos**, compare cada linha de imagem com o original. A indicação de baixa confiança usa o menor índice informado pelo leitor na página. Mesmo uma leitura com confiança alta pode conter erros. Corrigir um valor pede uma nova confirmação. Ignore as linhas que não devem entrar na semana.
6. **Adicionar à semana** cria rascunhos e preserva as fichas existentes. A publicação é uma ação à parte.

## Dados e limites técnicos

- O navegador carrega os arquivos do motor e do idioma da própria instalação ao usar OCR. O PDF, as imagens rasterizadas, o texto livre, os índices de confiança e a página ficam fora do pedido de salvamento. O servidor recebe somente os campos confirmados.
- Cada página sem séries reconhecidas entra no OCR uma vez, em ordem. Se o PDF tiver uma tabela parcialmente reconhecida como texto nativo, confira o que faltou manualmente. A leitura de imagem da mesma página poderia duplicar exercícios.
- A imagem de trabalho tem no máximo 4 milhões de pixels e 8.192 pixels por lado. A leitura limita imagens internas muito grandes e pode deixar uma página em branco. Reduza a resolução do arquivo de origem nesse caso. Um processo isolado no navegador é encerrado a cada página, em caso de erro e ao cancelar. O limite é de 20 segundos para o texto e mais 20 segundos por página selecionada.
- O leitor aceita até 150 mil caracteres e 500 exercícios por arquivo. Aplicam-se os limites de tamanho de cada ficha do editor.
- Use um navegador atualizado com WebAssembly e suporte à descompressão gzip. O servidor libera a execução do WebAssembly somente na política de segurança do processo de OCR. O pacote offline do aluno fica sem o motor e o modelo de idioma.
- Consulte [créditos e licenças](../public/ocr-creditos.txt). A versão é fixada em `package-lock.json`. O build inclui o texto da licença Apache 2.0 em `/ocr-apache-2.0.txt`.

## Verificação

Execute `node --test tests/ocr.test.ts tests/advanced.test.ts` e, após `npm run build`, `node tests/ocr.mjs`. O cenário usa páginas sintéticas com texto, imagem, inclinação, tabela e uma página ilegível. Inclui cancelamento durante a abertura do PDF e durante o OCR, seleção em duas etapas, teclado, larguras de 320 a 1.440 px e inspeção de tráfego.

Antes de liberar o recurso no piloto, repita com um aparelho de entrada. Registre tempo, pico de memória e recuperação após cancelar uma ficha de 20 páginas. Confirme com documentos autorizados se a qualidade atende às fichas usadas pelos profissionais.
