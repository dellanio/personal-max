# Demonstrações originais do PersonalMax

Os arquivos desta expansão com selo **3D** são ilustrações de movimento criadas para o PersonalMax. O modelo, os equipamentos, as poses e o cenário são gerados por código próprio. Não representam pessoas reais. A produção não usa gravações, fotografias, trilhas sonoras nem modelos 3D de terceiros. A tipografia do selo é DejaVu Sans Bold. Consulte a [licença da família DejaVu](https://dejavu-fonts.github.io/License.html).

## Origem e uso

O identificador interno `LicenseRef-PersonalMax-Original` distingue a produção própria das adaptações de mídia externa. O destino previsto é o uso no PersonalMax. Este registro não concede uma licença pública de reutilização e não registra aprovação profissional ou jurídica. Qualquer outro uso depende dos direitos aplicáveis.

Em [revisoes.json](revisoes.json), `base` preserva os créditos e as somas de verificação da versão 1.1. Em `changes`, cada ID identifica um movimento do [estúdio](../../tools/studio/shots.json). Um instante de referência indica a miniatura de um MP4 silencioso. Dois instantes indicam duas vistas estáticas do movimento em WebP. As vistas 3D têm a mesma função das fotos da biblioteca anterior e são identificadas como ilustrações.

Os exercícios do acervo anterior mantêm seus próprios créditos. Os arquivos originais continuam disponíveis para as fichas já publicadas.

## Reproduzir a mídia

Use Python 3, G++ com C++17 e FFmpeg com libx264, WebP e drawtext. A tipografia vem do pacote DejaVu Sans. Se necessário, configure `PM_FONT` com o caminho absoluto do arquivo `DejaVuSans-Bold.ttf`. Os [termos do tipo de letra](../../tools/studio/DejaVu.txt) acompanham o código.

Na raiz, indique um destino separado dos arquivos publicados e os IDs que deseja gerar.

```sh
python3 tools/studio/render.py --dest test-results/estudio --jobs 2 f148 pm001 pm015 pm321
```

Para preparar uma correção após a primeira publicação, acrescente `--version 2` ao comando e indique os IDs que precisam mudar. A opção define o número da versão nos nomes de saída. Confira a [orientação sobre suspensão e substituição](REVISAO.md) antes de atualizar o catálogo.

Sem IDs o comando renderiza as 390 demonstrações. Cada vídeo tem 144 quadros, com uma miniatura extraída no instante registrado em `shots.json`. A posição de cada par é renderizada diretamente. Variações de processador, compilador e codificador podem mudar os bytes finais. Compare os arquivos com o inventário e repita a [revisão](REVISAO.md) quando houver alteração.

As poses e a mecânica dos equipamentos são aproximações para ilustração. A validação da postura, da trajetória, dos apoios e da adequação das instruções cabe ao profissional responsável.

## Ambiente de referência

A comparação local de duas execuções completas confirmou 780 arquivos idênticos. O ambiente x86-64 usou Python 3.12.14, G++ 14.2.0, FFmpeg 7.1.5, libx264 0.164.3108, libwebp 1.5.0 e DejaVu 2.37. O compilador usa as instruções nativas do processador.

Para conferir uma nova geração no mesmo ambiente, rode o comando acima sem os IDs e compare os arquivos em `test-results/estudio/` com os nomes correspondentes em `public/media/`. As mídias das fichas históricas ficam fora do estúdio.
