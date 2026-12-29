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

### Ensaio com 20 páginas

Depois da compilação interna, execute os comandos separadamente com a porta 3997 livre. O primeiro usa tabelas com unidades no cabeçalho. O segundo repete a ficha em linhas compactas, como “Rosca direta 3 x 10 12,5 kg 61 s”.

```sh
npm run check:ocr20
npm run check:ocr20 -- --compact
```

Cada PDF sintético tem uma página com texto, 19 digitalizadas e um descanso diferente por página. O ensaio cancela o processamento, confere a prévia e o rascunho, reinicia a leitura e compara o nome completo, o exercício selecionado no catálogo, as séries, as repetições, a carga e o descanso de cada linha aceita com a página de origem. Exige revisão manual e termina sem adicionar exercícios. O navegador emula 390 × 844 com a CPU limitada a metade da velocidade de referência.

- `recognized` conta as linhas encontradas nas 20 páginas. `missing` lista as páginas omitidas. Se faltar uma linha, o teste exige que a prévia mostre quais páginas ficaram de fora e termina com erro. Registre **Repetir** para H04 e confira o original. Uma seleção vazia ou divergente no catálogo também exige repetir a conferência. Não complete uma unidade ambígua por inferência.
- `cancelMs` vai da ação de cancelar ao encerramento do processo de OCR e ao aviso na tela. `readMs` vai do reinício à mensagem de conclusão. A primeira abertura e o cancelamento ficam fora desse segundo tempo.
- No Linux, `pssBaseMB` e `pssPeakMB` representam a soma da memória proporcional (PSS) dos processos dessa instância do Chromium em MB decimais. Acompanhe `samples`, a quantidade de leituras completas com intervalo nominal de 250 ms. O maior valor observado inclui o navegador inteiro e pode omitir picos entre leituras. `null` indica falta de medição.

Antes de liberar o recurso no piloto, repita com um aparelho de entrada. Registre tempo, pico de memória e recuperação após cancelar uma ficha de 20 páginas. Confirme com documentos autorizados se a qualidade atende às fichas usadas pelos profissionais.
