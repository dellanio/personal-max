import { Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import type { Framing } from './asset.ts'

// The source view tracks the athlete's full range, but a cable tower or a machine can
// extend beyond it. Fit the visible equipment in camera space just once per model.
export function frameEquipment(
  source: Framing,
  objects: Object3D[],
  moving: Mesh[] = [],
  poses?: Float32Array,
): Framing {
  if (!objects.length) return source
  const from = new Vector3(...source.from).normalize()
  const center = new Vector3(...source.center)
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), from).normalize()
  if (!right.lengthSq()) right.set(1, 0, 0)
  const up = new Vector3().crossVectors(from, right)
  const point = new Vector3()
  let xMin = -source.width / 2,
    xMax = -xMin
  let yMin = -source.height / 2,
    yMax = -yMin
  function include(object: Mesh, matrix: Matrix4) {
    const position = object.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrix).sub(center)
      const x = right.dot(point),
        y = up.dot(point)
      // Keep a small margin around the nearest parts in perspective.
      const padding = 0.07 * Math.max(0, from.dot(point)) + 0.035 * Math.min(source.width, source.height)
      xMin = Math.min(xMin, x - padding)
      xMax = Math.max(xMax, x + padding)
      yMin = Math.min(yMin, y - padding)
      yMax = Math.max(yMax, y + padding)
    }
  }
  for (const object of objects) {
    if (!(object instanceof Mesh) || !object.visible) continue
    object.updateWorldMatrix(true, false)
    include(object, object.matrixWorld)
  }
  // A lever can pass above a machine's frame. Sample its path without moving the live mesh.
  if (moving.length && poses) {
    const frames = poses.length / (7 * moving.length)
    const matrix = new Matrix4(),
      position = new Vector3(),
      rotation = new Quaternion()
    const intervals = Math.min(8, frames - 1)
    for (let step = 0; step <= intervals; step++) {
      const frame = Math.round((step * (frames - 1)) / Math.max(1, intervals))
      moving.forEach((mesh, i) => {
        const offset = 7 * (moving.length * frame + i)
        position.fromArray(poses, offset)
        rotation.fromArray(poses, offset + 3).normalize()
        include(mesh, matrix.compose(position, rotation, mesh.scale))
      })
    }
  }
  center.addScaledVector(right, (xMin + xMax) / 2).addScaledVector(up, (yMin + yMax) / 2)
  return { ...source, center: center.toArray(), width: xMax - xMin, height: yMax - yMin }
}
