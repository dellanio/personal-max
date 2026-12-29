# Exercícios 3D do TalkToFit

**Disponíveis para revisão interna.** O PersonalMax inclui 414 exercícios interativos no ambiente de teste. A versão pública continua com 270 exercícios e 124 vídeos. A fila F05 e seus critérios de aprovação permanecem independentes.

## Experimentar na biblioteca

Com Node.js 24 e as dependências instaladas, execute `npm run build` e `npm start` em ambiente local de teste. Abra [o editor local](http://localhost:3000) e use um aluno fictício. O editor e a API precisam usar o mesmo catálogo. Mantenha origem, `DATA_DIR` e chave de avaliações separados dos de produção. O servidor de produção recusa bancos com prescrições internas de 3D, inclusive no histórico de restauração. Se isso ocorrer, confira o diretório configurado e preserve os dois bancos.

1. Ative **3D** na Biblioteca. Pesquise pelo nome em português, pelo original em inglês ou pelo ID. Experimente `ttf073` para o leg press 45° unilateral, `ttf681` para a rosca direta com barra W e `ttf674` para o nado crawl.
2. Abra um exercício e confira **Posição 1** e **Posição 2**. Em sustentações, a segunda imagem pode mostrar outro ângulo. Selecione **Abrir 3D** para iniciar a demonstração.
3. Arraste para girar, use a pinça ou a roda do mouse para aproximar e **Vista inicial** para voltar. Os botões de giro também funcionam pelo teclado. Use a barra de quadros para pausar em uma posição. Se o aparelho pede redução de movimento, a reprodução começa pausada.
4. Alterne o modelo feminino e o masculino. Selecione um músculo ou toque na região destacada. A cor ilustra a área de trabalho descrita pela fonte. Ela não mede a ativação muscular individual.
5. Em **Comparar execução**, a marca vermelha **Erro simulado** identifica um exemplo a evitar. Selecione **Ver execução correta** para voltar. As orientações em português ainda dependem de revisão profissional.

O visualizador usa WebGL 2. Se ele estiver indisponível ou o carregamento falhar, as imagens ficam acessíveis. As fichas internas abertas com conexão em localhost ou HTTPS salvam somente as mídias e os componentes usados na ficha e, se necessário, no treino em andamento. O funcionamento sem rede depende de concluir o carregamento e manter espaço disponível no navegador.

## Como os catálogos foram comparados

A [tabela de correspondências](talktofit.tsv) relaciona os 682 nomes da [versão 61230a8 do TalkToFit](https://github.com/cihataykas/talktofit-3d-exercises/tree/61230a8e997d0199d31db7978fc77ba22f13c1dd) aos IDs do PersonalMax. A referência anterior foi o [catálogo no commit 4a62085](https://github.com/dellanio/personal-max/tree/4a62085ee8b16d624e4fc53afc3ed1b73c7febdf) com 270 exercícios publicados e 330 em revisão.

| Situação na comparação | Linhas do TalkToFit | IDs distintos do PersonalMax |
| --- | ---: | ---: |
| Já publicado | 165 | 161 |
| Já no lote F05 em revisão | 103 | 102 |
| Adicionado com 3D interativo, em revisão | 414 | 414 |
| **Total comparado** | **682** | **677** |

A comparação considera trajetória, ângulo, posição do corpo, apoio, equipamento, pegada, lateralidade e ritmo. Nomes equivalentes preservam o ID e a mídia local. Cinco nomes adicionais apontam para IDs que já aparecem na tabela (`83`, `380`, `f26`, `f144` e `pm308`). Por exemplo, a bicicleta ergométrica vertical aparece no material local de `f26`. O leg press unilateral a 45° tem um plano de movimento diferente da versão horizontal `pm312` e ganhou o ID `ttf073`. A coluna **Referência próxima** serve para comparação. Ela não autoriza uma substituição na ficha.

O ambiente de teste soma os 600 cadastros anteriores e os 414 novos, chegando a **1.014 exercícios**. São 400 vídeos, 200 exercícios com pares de imagens e 414 com 3D interativo. Os 828 arquivos de movimento e as 828 imagens de apoio desses últimos representam dois modelos e duas vistas de cada exercício. Eles não entram no contador de vídeos. As novas categorias de conteúdo se distribuem por força (273), funcional (38), core (33), mobilidade (31), cardio (25), alongamento (7) e pliometria (7).

### Conferir variações próximas

A coluna **Observação** descreve o que distingue cada uma das 414 inclusões. Há 365 com referência próxima e 49 sem equivalente direto. Em exercícios de resistência, o protocolo também pode gerar um cadastro separado. Os IDs `ttf657`, `ttf658` e `ttf659` identificam aquecimento, volta à calma e intervalos na bicicleta. Todos têm `f26` como referência. Por isso, a contagem inclui variações e protocolos de treino.

Em caso de dúvida, compare o movimento da referência local com as duas versões do 3D antes de emitir o parecer. Na remada `ttf403`, por exemplo, o modelo usa dois kettlebells. O exercício `2669` usa dois halteres e `f119` usa um kettlebell. Na rosca martelo `ttf345`, os braços sobem simultaneamente. O vídeo de `272` mostra a forma alternada.

## Origem e arquivos

- O [registro de origem do TalkToFit](https://github.com/cihataykas/talktofit-3d-exercises/blob/61230a8e997d0199d31db7978fc77ba22f13c1dd/PROVENANCE.md) descreve movimentos programados, modelos corporais gerados com o Tripo em plano pago e equipamentos do [gym3d](https://github.com/devteamdrew/gym3d/tree/6d4d3183bb5e8739a1fef5063fe048bd7049dfdf). A equipe de direitos deve conferir a documentação e as condições de distribuição.
- O visualizador em `src/motion/player` adapta o código web de Mustafa Cihat Aykaş. Os avisos MIT do [TalkToFit](../../public/motion/v1/LICENSE.txt), [gym3d](../../public/motion/v1/gym3d-LICENSE.txt), [Three.js](../../public/motion/v1/three-LICENSE.txt) e [fflate](../../public/motion/v1/fflate-LICENSE.txt) acompanham os arquivos locais. A ficha de teste dá acesso aos textos completos.
- Em `public/motion/v1`, cada `ttfNNN.zip` inclui os dois movimentos TTF1 originais e um `info.json` com músculos e erros em português. Oito estruturas corporais, duas texturas e 497 componentes de equipamento são compartilhados. As dependências por exercício ficam em `src/motion/assets.json`. Nenhuma consulta ao GitHub é necessária durante o treino.
- Os nomes, orientações e termos de busca ficam em `src/motion/entries.ts`. As traduções de músculos e erros ficam em `tools/talktofit/pt.json`. O ID é estável e independe da posição de cada linha no catálogo externo.

## Verificação e homologação

Execute `npm run motion:audit` para validar o mapeamento, os arquivos, as referências de equipamento, as assinaturas e o inventário [revisoes-3d.json](revisoes-3d.json). Para testar todos os modelos no Chromium, execute `npm run motion:render`. Para uma amostra, use `npm run motion:render -- ttf073 ttf681`. A variável `CHROMIUM` aceita o caminho do executável. O teste amostra o ciclo e as simulações de erro. A inspeção de segurança e técnica continua a cargo do profissional.

Cada ID tem revisão de execução e de direitos pendente. A assinatura inclui a origem, o cadastro, as orientações, os créditos, as duas imagens e as dependências. A revisão profissional deve conferir a correspondência com o exercício, os dois modelos, a trajetória, as cargas representadas, os apoios, os avisos e as imagens. A de direitos deve conferir a procedência e o uso autorizado de cada componente.

O inventário não concede aprovação. Alterações de conteúdo exigem uma nova conferência. A publicação futura requer os dois pareceres e uma mudança explícita na seleção de produção. O build atual exclui todo o lote interativo. O fluxo de [pareceres do F05](REVISAO.md) não o altera. Os novos IDs também ficam fora das sugestões automáticas de treino.

- `npm run check` testa o ambiente interno, inclusive a busca, a comparação, os dois modelos, o modo offline e a recuperação de falhas.
- `npm run check:release` recompila a versão de produção, confere as restrições da API e verifica a ausência dos arquivos 3D e do visualizador. Use `NODE_ENV=production` com esse build.

## Conferir a importação

Os arquivos necessários já estão no repositório do PersonalMax. Para conferir a origem, execute os comandos abaixo em uma cópia de trabalho com as dependências instaladas. O importador lê apenas os dados e as licenças do clone externo.

```sh
git clone https://github.com/cihataykas/talktofit-3d-exercises.git ../talktofit-3d-exercises
git -C ../talktofit-3d-exercises checkout --detach 61230a8e997d0199d31db7978fc77ba22f13c1dd
npm run motion:import -- ../talktofit-3d-exercises
npm run motion:render
npm run motion:audit
```

O importador verifica o commit, o catálogo e os arquivos existentes. O modo `npm run motion:render -- --write` gera apenas as imagens ausentes em uma cópia de preparação. A renderização pode variar entre navegadores e GPUs. Preserve os arquivos revisados, use uma nova versão de mídia para mudanças e valide novamente os itens afetados. Nunca sobrescreva demonstrativos de uma ficha já distribuída.
