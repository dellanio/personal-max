import { env, pipeline } from '@huggingface/transformers'
import { fileURLToPath } from 'node:url'

env.allowRemoteModels = false
env.localModelPath = fileURLToPath(new URL('../models/', import.meta.url))
env.useFSCache = false
const load = () =>
  pipeline('automatic-speech-recognition', 'whisper-base', {
    dtype: 'q8',
    device: 'cpu',
    local_files_only: true,
    session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
  })
let model: ReturnType<typeof load> | undefined
export async function transcribe(audio: Float32Array) {
  model ??= load().catch((error) => {
    model = undefined
    throw error
  })
  const result = await (
    await model
  )(audio, { language: 'portuguese', task: 'transcribe', max_new_tokens: 96 })
  return (Array.isArray(result) ? result[0] : result).text.trim()
}
