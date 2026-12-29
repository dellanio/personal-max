# Revisão das demonstrações

O kit F05 cobre 600 exercícios, 400 vídeos e 200 pares de imagens. Esta expansão acrescenta 330 exercícios e troca as duas fotos por vídeo em 60 IDs anteriores. Todos os novos arquivos têm o selo **3D**. Os originais de fichas antigas permanecem disponíveis.

Os [414 exercícios interativos do TalkToFit](TALKTOFIT.md) têm inventário próprio e ficam fora deste kit. Os pareceres dos lotes F05 não autorizam a publicação do 3D interativo.

## Revisar sem internet

1. Extraia a pasta inteira de `revisao-biblioteca.zip` e abra `index.html` em um navegador com H.264. Em equipamentos que bloqueiam arquivos locais, use Node.js 24 na pasta extraída, execute `node local.mjs` e abra [a página local](http://127.0.0.1:5189/). Encerre com Ctrl+C. O servidor local só disponibiliza os arquivos do painel.
2. Escolha **Piloto** para ver os 12 vídeos iniciais. Busque `pm015` em **Todos os lotes** para ver o primeiro par. A fila tem três lotes de 130 itens, divididos em grupos de 13. O piloto faz parte do lote 1 e os números de linha correspondem à aba **Fila** da [planilha](../superpowers/plans/2026-12-27-biblioteca-600.xlsx).
3. O profissional de educação física usa **Execução**. Veja o ciclo completo, avance quadro a quadro e use a câmera lenta para conferir trajetória, estabilização, apoios, equipamento, orientação, erro comum e alternativas. Confira a entrada e a sustentação em posições estáticas, o impulso e a aterrissagem nos saltos. Confira as duas posições dos pares.
4. O responsável por **Direitos** confere a autoria, a origem, as condições de uso e as eventuais autorizações. O kit inclui créditos, [registro de origem](ORIGINAIS.md), licenças e o código do estúdio. O selo 3D identifica ilustrações originais. O responsável avalia se a documentação basta para o uso proposto.
5. Informe o código de responsável autorizado pela equipe. Use **Aprovar** ou descreva a correção e selecione **Pedir ajuste**. Uma observação sem decisão fica em rascunho. Os contadores se referem aos pareceres deste navegador, na função selecionada.
6. Use **Exportar pareceres** antes de sair. O armazenamento do navegador é uma conveniência e pode ser apagado ou bloqueado. A função **Importar** junta arquivos JSON compatíveis e recusa decisões conflitantes. Guarde uma cópia privada do JSON e entregue ao responsável pelo projeto por um canal de confiança. Evite dados pessoais.

## Gerar e conferir o kit

Na raiz do repositório, com Node.js 24, dependências instaladas, FFmpeg e FFprobe disponíveis, execute os comandos abaixo.

```sh
npm run library:audit -- --candidate
npm run library:review
```

O segundo comando confere as mídias, gera o painel e grava `test-results/revisao-biblioteca.zip`. A pasta fica fora do aplicativo e do Git. O pacote é destinado à revisão interna. Os documentos privados de autorização devem permanecer fora da pasta.

## Conferir e registrar os pareceres

A equipe deve verificar a identidade, a qualificação e a autorização dos revisores. O código informado é público no inventário. A assinatura de conteúdo vincula o parecer à versão da mídia, à ficha de exercício, às alternativas exibidas no painel e aos dados de origem. Identidade e autoria do parecer dependem da conferência do operador.

Primeiro simule. Confira cada retorno e combine os pedidos de ajuste com a equipe.

```sh
npm run library:import -- /pasta-privada/pareceres.json
```

Somente após a conferência, grave o resultado e examine a alteração local.

```sh
npm run library:import -- /pasta-privada/pareceres.json --apply
git diff -- docs/biblioteca/revisoes.json
npm run library:audit
```

- O inventário armazena o papel, o código do responsável, a data em UTC e a assinatura. As observações continuam no JSON privado.
- Um pedido de ajuste invalida a aprovação daquele papel e bloqueia novas aprovações para essa versão. Corrija o conteúdo, confira os IDs afetados e distribua um kit atualizado. Uma alteração de nome, equipamento ou grupo pode mudar também as alternativas de outros exercícios. Confira todos os IDs apontados pela auditoria. Ambas as revisões precisam corresponder ao conteúdo corrigido. Pareceres repetidos idênticos podem ser reimportados.
- A auditoria completa retorna código 1 enquanto houver pendências. A opção `--candidate` permite testar o conjunto em revisão. Mantenha a planilha alinhada com os pareceres, com a auditoria e, após a publicação efetiva, com o commit correspondente.

## Corrigir um movimento

Trabalhe em uma cópia separada do pacote que atende os alunos. Confira o pedido de ajuste no JSON privado. Atualize os dados, o [estúdio e os arquivos da demonstração](ORIGINAIS.md), o crédito, a origem e a linha correspondente da planilha conforme necessário. Mantenha os documentos confidenciais fora do repositório.

Execute `npm run library:refresh` para listar os IDs cujo conteúdo mudou. A simulação também considera mudanças nas alternativas. Confira o resultado antes de gravar. Se apenas `pm001` mudou, use o exemplo abaixo.

```sh
npm run library:refresh -- --apply pm001
git diff -- docs/biblioteca/revisoes.json
npm run library:review
```

Informe todos os IDs listados, separados por espaços. A gravação exige a lista exata e uma auditoria técnica sem erros. Ela invalida os pareceres anteriores desses itens e preserva os demais. Uma rejeição continua vinculada à versão recusada. A equipe deve recolher os dois pareceres da versão corrigida antes da publicação.

## Suspender uma demonstração já liberada

Se houver problema com o conteúdo ou os direitos de uma demonstração da expansão, parta da **última versão aprovada em produção**. Preserve os registros dos pareceres daquela versão. Em `docs/biblioteca/revisoes.json`, acrescente o campo `suspended` na raiz, ao lado de `base` e `changes`. Por exemplo, use `"suspended": ["pm001", "f148"]` somente se os dois IDs já tiverem sido liberados. Execute `npm run check:release` e siga o [procedimento de atualização](../OPERACAO.md). A auditoria completa sinaliza suspensões até que a equipe as resolva.

A compilação retira as mídias e os créditos específicos e preserva os demais exercícios. As fichas antigas continuam editáveis. O personal deve substituir os exercícios suspensos para publicar uma nova versão. Nos links atuais, uma atualização de mídia da 1.1 volta a mostrar o par de fotos original. Um exercício sem acervo anterior exibe um aviso.

Para corrigir uma mídia publicada, mantenha o ID e avance a versão no oitavo campo da linha do catálogo. Por exemplo, troque o final `|Cardio|video` por `|Cardio|video|v2` e use `pm001-v2.mp4` e `pm001-v2.webp`. Em pares, use `|fotos|v2` e os sufixos `-v2.webp` e `-v2-2.webp`. Repita a revisão na cópia separada e retire o ID de `suspended` somente após as aprovações. Verifique a seleção de produção antes de atualizar o serviço. Nunca sobrescreva uma mídia publicada na mesma URL.
