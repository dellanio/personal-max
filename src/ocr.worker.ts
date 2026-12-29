// One short-lived worker per page. It receives only a locally rasterized PNG
// and two build-controlled asset URLs. No page data leaves the device.
type Engine = {
  Init(path: null, language: string, engine: number, config?: string): number
  SetVariable(key: string, value: string): void
  SetImageFile(orientation: number, angle: number): number
  FindLines(): void
  GetGradient(): number
  Recognize(monitor: null): number
  GetTSVText(): string
  End(): void
}
type Core = { FS: { writeFile: (name: string, bytes: Uint8Array) => void }; TessBaseAPI: new () => Engine }
declare function TesseractCore(): Promise<Core>
declare function importScripts(path: string): void
async function read({ core, language, image }: { core: string; language: string; image: Blob }) {
  for (const url of [core, language]) {
    if (new URL(url, location.origin).origin !== location.origin) throw Error()
  }
  importScripts(core)
  const response = await fetch(language, { credentials: 'omit', redirect: 'error' })
  if (!response.ok || !response.body) throw Error()
  const model = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const module = await TesseractCore()
  module.FS.writeFile('por.traineddata', new Uint8Array(model))
  module.FS.writeFile('/input', new Uint8Array(await image.arrayBuffer()))
  const api = new module.TessBaseAPI()
  try {
    if (api.Init(null, 'por', 1, undefined) !== 0) throw Error()
    api.SetVariable('user_defined_dpi', '216')
    api.SetVariable('tessedit_pageseg_mode', '3')
    if (api.SetImageFile(1, 0) !== 0) throw Error()
    api.FindLines()
    const angle = api.GetGradient()
    api.SetVariable('tessedit_pageseg_mode', '6')
    if (api.SetImageFile(1, Number.isFinite(angle) && Math.abs(angle) < 0.25 ? angle : 0) !== 0)
      throw Error()
    if (api.Recognize(null) !== 0) throw Error()
    return api.GetTSVText()
  } finally {
    api.End()
  }
}
self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ tsv: await read(data) })
  } catch {
    self.postMessage({ error: true })
  }
}
