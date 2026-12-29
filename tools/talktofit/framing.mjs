import assert from 'node:assert/strict'
import sharp from 'sharp'

// The preview has a light, uniform background. Ignore isolated WebP compression artifacts.
export async function assertFraming(bytes, name) {
  const image = sharp(bytes)
  assert.equal((await image.metadata()).format, 'webp', name)
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  assert.deepEqual([width, height, channels], [600, 460, 3], name)
  const checkEdge = (start, step, count) => {
    let foreground = 0
    for (let i = 0; i < count; i++) {
      const pos = channels * (start + step * i)
      if (data[pos] < 211 && data[pos + 1] < 217 && data[pos + 2] < 218) foreground++
    }
    assert.ok(foreground <= 3, name + ' com possível corte na borda. Revise o enquadramento.')
  }
  checkEdge(0, 1, width)
  checkEdge(width * (height - 1), 1, width)
  checkEdge(0, width, height)
  checkEdge(width - 1, width, height)
}
