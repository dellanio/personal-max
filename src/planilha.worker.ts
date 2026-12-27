import { readWorkbook } from './readWorkbook'
self.onmessage = async ({ data: file }: MessageEvent<File>) => {
  try {
    const data = readWorkbook(file.name, new Uint8Array(await file.arrayBuffer()))
    self.postMessage({ data })
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : 'Falha ao ler a planilha.' })
  }
}
