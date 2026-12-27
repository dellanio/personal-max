# Ditado local em português

Arquivos do [Whisper Base](https://huggingface.co/openai/whisper-base) no formato [ONNX da comunidade](https://huggingface.co/onnx-community/whisper-base/tree/27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c), revisão `27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c`. O pacote conserva os modelos quantizados e os arquivos de configuração e tokenização sem alterações. A conversão informa a licença [Apache 2.0](LICENSE.txt). Consulte também a [licença do Whisper original](LICENSE-Whisper.txt).

A execução é feita no servidor via Transformers.js e ONNX Runtime, em CPU. O carregamento remoto está desativado. Para verificar os arquivos recebidos, use `sha256sum -c SHA256SUMS` dentro desta pasta. O ditado não é usado para treinar o modelo.
