import { Tokenizer } from '@huggingface/tokenizers'
import * as ort from 'onnxruntime-node'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { suggestionCatalog as catalog } from '../src/catalog.ts'

const dir = fileURLToPath(new URL('../models/minilm/', import.meta.url))
async function init() {
  const json = async (name: string) => JSON.parse(await readFile(dir + name + '.json', 'utf8'))
  const tokenizer = new Tokenizer(await json('tokenizer'), await json('tokenizer_config'))
  const session = await ort.InferenceSession.create(dir + 'model_quantized.onnx', {
    intraOpNumThreads: 2,
    interOpNumThreads: 1,
    executionProviders: ['cpu'],
  })
  async function encode(sentences: string[]) {
    const tokens = sentences.map((text) => {
      const { ids } = tokenizer.encode(text, { add_special_tokens: true })
      return ids.length > 128 ? [...ids.slice(0, 127), 2] : ids
    })
    const width = Math.max(...tokens.map((t) => t.length)),
      size = tokens.length * width
    const ids = new BigInt64Array(size).fill(1n),
      mask = new BigInt64Array(size)
    tokens.forEach((row, i) =>
      row.forEach((id, j) => {
        ids[i * width + j] = BigInt(id)
        mask[i * width + j] = 1n
      }),
    )
    const tensor = (data: BigInt64Array) => new ort.Tensor('int64', data, [tokens.length, width])
    const { last_hidden_state: out } = await session.run({
      input_ids: tensor(ids),
      attention_mask: tensor(mask),
      token_type_ids: tensor(new BigInt64Array(size)),
    })
    const values = out.data as Float32Array,
      dims = out.dims[2]
    // Mean pooling over real tokens only, followed by L2 normalization.
    return tokens.map((row, i) => {
      const vec = new Float32Array(dims)
      for (let j = 0; j < row.length; j++)
        for (let k = 0; k < dims; k++) vec[k] += values[(i * width + j) * dims + k] / row.length
      const norm = Math.hypot(...vec) || 1
      return vec.map((n) => n / norm)
    })
  }
  const vectors: Float32Array[] = []
  for (let i = 0; i < catalog.length; i += 12) {
    vectors.push(
      ...(await encode(
        catalog
          .slice(i, i + 12)
          .map((e) => e.name + '. ' + e.muscle + ' com ' + e.equipment + '. ' + e.aliases),
      )),
    )
  }
  return async (query: string) => {
    const [q] = await encode([query])
    return vectors.map((v) => v.reduce((sum, x, i) => sum + x * q[i], 0))
  }
}
let encoder: ReturnType<typeof init> | undefined
export async function similarities(query: string) {
  encoder ??= init().catch((e) => {
    encoder = undefined
    throw e
  })
  return (await encoder)(query)
}
