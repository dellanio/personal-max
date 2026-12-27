# Modelo local do PersonalMax

O assistente utiliza o modelo multilíngue [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) da comunidade Sentence Transformers. A [conversão ONNX por Xenova](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/tree/2c4055b12046f11709e9df2c122e59ffbdc2f900) e o tokenizador foram obtidos na revisão `2c4055b12046f11709e9df2c122e59ffbdc2f900`. O modelo original declara a [licença Apache 2.0](LICENSE.txt). O pacote conserva os arquivos dessa revisão sem alterações. O peso quantizado foi copiado da subpasta `onnx/`.

O servidor lê esses arquivos com ONNX Runtime no processador. Para conferir a integridade da cópia, execute `sha256sum -c SHA256SUMS` dentro desta pasta. Os textos dos pedidos e os dados de alunos não fazem parte do modelo.
