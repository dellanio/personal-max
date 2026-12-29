---
tags: ["personal-max", "biblioteca", "F05"]
tier: "procedural"
---
# PersonalMax · Revisar e publicar a biblioteca de exercícios

O plano F05 está em docs/superpowers/plans/2026-12-27-biblioteca-600.md. A referência pública da versão 1.1 inclui 270 exercícios e 124 vídeos. O conjunto completo de teste chega a 600 exercícios, 400 vídeos e 200 pares. A expansão usa demonstrações originais identificadas com selo 3D.

## Verificar uma entrega

1. Com Node.js 24, FFmpeg e FFprobe, execute npm run library:audit -- --candidate e npm run check. Esse modo inclui os candidatos e informa quantos itens aguardam revisão.
2. Gere o kit interno com npm run library:review. A fila tem 30 grupos de 13 itens. Consulte docs/biblioteca/REVISAO.md para o piloto, o par pm015 e a importação de pareceres. Confira a identidade dos revisores e mantenha os arquivos privados fora do Git.
3. A execução e os direitos precisam de pareceres humanos correspondentes ao conteúdo atual em docs/biblioteca/revisoes.json. Um pedido de ajuste retém o item. Cada alteração de conteúdo exige rever a assinatura e obter os novos pareceres.
4. Execute npm run check:release para conferir a seleção de produção. Só entram os lotes completos e consecutivos aprovados. O build de produção preserva as mídias históricas. Antes de fechar a meta integral, confirme npm run library:audit sem a opção de candidatos e confira as contagens publicadas.

## Corrigir uma demonstração

Em uma cópia separada, execute npm run library:refresh para conferir quais assinaturas mudaram, inclusive nas alternativas. Grave com --apply e a lista exata de IDs, gere outro kit e obtenha os dois novos pareceres. Nunca troque os bytes de uma mídia já publicada na mesma URL. Use a versão seguinte no catálogo e no estúdio.

Para suspender conteúdo já publicado, parta da última versão aprovada e use suspended em docs/biblioteca/revisoes.json conforme docs/biblioteca/REVISAO.md. Preserve a tabela library_history e os IDs das fichas. A produção recusa pacotes que removem IDs ou regridem versões. Verifique as URLs, os registros do aluno e o cache na reconexão.

## Revisar os exercícios interativos

Considere os 600 exercícios do F05 como a base anterior ao 3D interativo. O lote TalkToFit adiciona 414 exercícios em revisão e leva o catálogo interno a 1.014. A tabela docs/biblioteca/talktofit.tsv compara 682 movimentos da fonte com os IDs locais. Para conferir um deles, ative o filtro 3D e pesquise pelo ID, por exemplo ttf073. Preserve os IDs ao atualizar a origem, mesmo se a ordem das linhas mudar.

Consulte docs/biblioteca/TALKTOFIT.md e execute npm run motion:audit e npm run motion:render. As revisões de execução e direitos em docs/biblioteca/revisoes-3d.json são independentes do kit F05. O build de produção exclui o lote interativo inteiro até a homologação. Valide essa separação com npm run check:release.
