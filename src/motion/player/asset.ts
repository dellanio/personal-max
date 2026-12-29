// Adapted from TalkToFit, MIT © 2026 Mustafa Cihat Aykaş. See public/motion/v1/LICENSE.txt.
/** Reads the original TTF1 files inside the local PersonalMax archives. */
import { unpackMovement, unpackPart } from '../packs.ts'

export type Sex = 'male' | 'female'
export type Vec3 = [number, number, number]

export interface Framing {
  center: Vec3
  from: Vec3
  height: number
  width: number
  radius?: number
}

export interface Header {
  layout: Record<string, [offset: number, bytes: number]>
  counts: number[]
  colors: number[]
}

export interface ClipHeader extends Header {
  rig: string
  rigHash: string
  fps: number
  steps: number[][]
  paths: Record<string, string>
  offsets?: string[]
  timings?: Record<string, string>
  overheadSwitch?: string
  prop?: string
  propJoints?: string[]
  stationary?: string
  /** Machines that stand still: name, position, and turn as a quaternion. */
  pieces?: [string, number, number, number, number, number, number, number][]
  /** Machine parts that move as they are. Their places are in the section `<path>Rigid`. */
  rigid?: string[]
  parts?: number[][]
  /** Height of a water surface. */
  water?: number
  shadows?: [number, number, number, number][]
  bounds?: [Vec3, Vec3]
  camera: Framing
  guides?: Record<string, Framing>
}

export interface RigHeader extends Header {
  joints: string[]
}

type Numbers = Float32Array | Uint16Array | Uint8Array
type Maker<T extends Numbers> = {
  new (buffer: ArrayBuffer, offset: number, length: number): T
  BYTES_PER_ELEMENT: number
}

export class Asset<H extends Header = Header> {
  readonly header: H
  private readonly bytes: ArrayBuffer
  private readonly start: number

  constructor(header: H, bytes: ArrayBuffer, start = 0) {
    this.header = header
    this.bytes = bytes
    this.start = start
  }

  has(key: string) {
    return key in this.header.layout
  }

  array<T extends Numbers>(key: string, Type: Maker<T>): T {
    const span = this.header.layout[key]
    if (!span) throw new Error(`Missing section "${key}"`)
    const [offset, size] = span
    const from = this.start + offset
    if (offset < 0 || from + size > this.bytes.byteLength || size % Type.BYTES_PER_ELEMENT) {
      throw new Error(`Damaged section "${key}"`)
    }
    return new Type(this.bytes, from, size / Type.BYTES_PER_ELEMENT)
  }

  floats(key: string) {
    return this.array(key, Float32Array)
  }
}

/** A clip is one file: "TTF1", the payload offset, a JSON header, the payload. */
export function readClip(bytes: ArrayBuffer): Asset<ClipHeader> {
  const view = new DataView(bytes)
  if (bytes.byteLength < 16 || view.getUint32(0) !== 0x54544631) throw new Error('Not a TTF1 clip')
  const start = view.getUint32(4, true)
  if (start < 16 || start % 16 || start >= bytes.byteLength) throw new Error('Damaged TTF1 clip')
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, start - 8))) as ClipHeader
  return new Asset(header, bytes, start)
}

/** Clips for both bodies travel together. Rigs and implements are shared across exercises. */
export class Library {
  private readonly shared = new Map<string, Promise<Asset>>()
  private current?: ReturnType<typeof unpackMovement>
  private readonly base: string
  private readonly scope = new AbortController()

  constructor(base: string) {
    this.base = base
  }

  dispose() {
    this.scope.abort()
    this.shared.clear()
    this.current = undefined
  }

  private async get(name: string, signal = this.scope.signal) {
    if (!/^[a-z0-9_-]+$/i.test(name)) throw Error('Nome de recurso inválido.')
    const response = await fetch(this.base + '/' + name + '.zip', { signal })
    if (!response.ok) throw Error('Recurso 3D indisponível.')
    return new Uint8Array(await response.arrayBuffer())
  }

  async movement(id: string, signal?: AbortSignal) {
    if (this.current?.info.id === id) return this.current
    const data = await this.get(id, signal)
    signal?.throwIfAborted()
    this.scope.signal.throwIfAborted()
    this.current = unpackMovement(id, data)
    return this.current
  }

  async clip(id: string, sex: Sex, signal?: AbortSignal) {
    return readClip((await this.movement(id, signal))[sex])
  }

  rig(name: string) {
    return this.part(name) as Promise<Asset<RigHeader>>
  }

  equipment(name: string) {
    return this.part(name)
  }

  skin(sex: Sex) {
    return this.base + '/' + sex + '.jpg'
  }

  private part(name: string) {
    let asset = this.shared.get(name)
    if (!asset) {
      asset = this.get(name).then((pack) => {
        const { header, bytes } = unpackPart(pack)
        return new Asset(header, bytes)
      })
      asset.catch(() => this.shared.delete(name))
      this.shared.set(name, asset)
    }
    return asset
  }
}
