# Memória do PersonalMax

Comece pelo [contexto do projeto](contexto/personal-max.md) e consulte o [procedimento de revisão da biblioteca](procedures/revisao-biblioteca.md). As páginas podem ser lidas diretamente no GitHub, sem instalar o AI Memory.

A pasta `.memory/` reúne as páginas compartilhadas do projeto `dellanio-personal-max` no workspace `default`. Use `contexto/` para o estado do produto, `decisions/` para decisões e seus motivos, `procedures/` para procedimentos, `concepts/` para conceitos e `gotchas/` para problemas conhecidos.

Para preparar a próxima rodada, consulte o [plano de homologação e piloto da versão 2.0](../docs/superpowers/plans/2026-12-29-homologacao-piloto.md). Para repetir os ensaios, siga a [verificação técnica](../docs/piloto/VERIFICACAO-TECNICA.md). Os modelos são públicos. Mantenha decisões individuais, dados de campo e evidências preenchidas fora da memória compartilhada.

Antes de avaliar uma distribuição, consulte os [direitos das fotos históricas](../docs/BIBLIOTECA.md#direitos-das-fotos-da-seleção-inicial) e o [modelo de aviso e retirada](../docs/piloto/AVISO.md). A licença dos dados do Free Exercise DB não comprova direitos sobre as fotos. Mantenha a decisão por item em área privada.

## Sincronizar com o AI Memory

O comando usa o [AI Memory](https://aimemory.sh/pt-br/install/) e o [WikiSync](https://github.com/akitaonrails/ai-memory/tree/v3.8.3/companions/ai-memory-wikisync) da versão 3.8.3. Com o Rust instalado, execute `cargo install --locked --path companions/ai-memory-wikisync` na raiz do código-fonte dessa versão do AI Memory. Os dois executáveis devem estar no `PATH`.

Em uma instalação nova, rode `ai-memory init`. Use uma única instância local do servidor com a API habilitada. Para iniciá-la manualmente, execute o comando abaixo em outro terminal.

```sh
ai-memory serve --transport http --enable-api --bind 127.0.0.1:49374
```

Na raiz do PersonalMax, execute estes comandos em ordem, conferindo o plano antes de aplicar as mudanças.

```sh
npm run memory
npm run memory -- --apply
npm run memory -- --check
```

A primeira sincronização importa as páginas do Git para uma instalação vazia. Nas seguintes, o WikiSync compara os dois lados. Para preservar metadados extras, edite as páginas existentes pelo AI Memory. Em caso de conflito, compare as versões antes de repetir a sincronização. O comando não propaga exclusões.

## Publicar alterações

Revise o conteúdo das páginas novas e o resultado de `git diff -- .memory` antes de incluir os arquivos no commit. A sincronização não faz commit nem push.

Compartilhe somente informações técnicas do projeto. Mantenha dados de alunos, avaliações físicas, conversas, credenciais e bancos de dados fora do Git. O comando lê o token de `AI_MEMORY_AUTH_TOKEN` ou do arquivo local `auth-tokens/default` do AI Memory. O estado em `.ai-memory-wikisync/` é privado de cada cópia do repositório.
