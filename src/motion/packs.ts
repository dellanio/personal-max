import { unzipSync, strFromU8 } from 'fflate'

export type MovementInfo = {
  id: string
  source: string
  frames: number
  fps: number
  muscles: { name: string; share: number }[]
  mistakes: { id: string; label: string; region: string }[]
}

const buffer = (data: Uint8Array) => data.slice().buffer

// Only fixed member names in local archives are allowed. No filesystem extraction.
export function openPack(bytes: Uint8Array) {
  if (bytes.length > 8 * 1024 * 1024) throw Error('Pacote 3D muito grande.')
  let total = 0
  const names = new Set<string>()
  return unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      total += originalSize
      if (
        !/^(info\.json|(data|female|male)\.bin)$/.test(name) ||
        !originalSize ||
        names.has(name) ||
        total > 12 * 1024 * 1024
      )
        throw Error('Pacote 3D inválido.')
      names.add(name)
      return true
    },
  })
}

export function unpackMovement(id: string, bytes: Uint8Array) {
  const files = openPack(bytes)
  if (!files['info.json'] || !files['female.bin'] || !files['male.bin'] || files['data.bin'])
    throw Error('Movimento 3D incompleto.')
  const info: MovementInfo = JSON.parse(strFromU8(files['info.json']))
  if (
    !/^ttf\d{3}$/.test(id) ||
    info?.id !== id ||
    !Array.isArray(info.muscles) ||
    !Array.isArray(info.mistakes) ||
    !Number.isSafeInteger(info.frames) ||
    info.frames < 2 ||
    !Number.isFinite(info.fps) ||
    info.fps <= 0
  )
    throw Error('Movimento 3D incompleto.')
  return { info, female: buffer(files['female.bin']), male: buffer(files['male.bin']) }
}

export function unpackPart(bytes: Uint8Array) {
  const files = openPack(bytes)
  if (!files['info.json'] || !files['data.bin'] || Object.keys(files).length !== 2)
    throw Error('Modelo 3D incompleto.')
  return { header: JSON.parse(strFromU8(files['info.json'])), bytes: buffer(files['data.bin']) }
}
