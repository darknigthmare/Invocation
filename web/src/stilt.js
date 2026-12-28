import * as T from 'three'

const { PI, cos, sin } = Math
const { smoothstep, lerp } = T.MathUtils
// Work in the parent leg's frame. The final pad stays horizontal, even on a
// sharp turn. Sibling bones keep the contact point independent of the knee.
export function bindStilt(geometry, material, { origin, knee, tip, yaw = 0, offset, mechanical = false }) {
  const root = new T.Vector3(...origin),
    bend = new T.Vector3(...knee),
    foot = new T.Vector3(...tip)
  const upper = bend.clone().sub(root),
    lower = foot.clone().sub(bend)
  const a = upper.length(),
    b = lower.length()
  // The foot may travel anywhere inside this circle before the two
  // bars straighten. Subtract the resting radius so a turn in the most
  // demanding direction still preserves the exact link lengths.
  const horizontal = Math.sqrt(Math.max(0, (a + b - 1e-5) ** 2 - (root.y - foot.y) ** 2))
  const excursion = mechanical
    ? Math.max(1e-6, horizontal - Math.hypot(root.x - foot.x, root.z - foot.z))
    : 0.68
  upper.normalize()
  lower.normalize()
  const at = new T.Vector3(),
    radial = new T.Vector3(),
    axis = new T.Vector3()
  const attr = geometry.attributes.position
  const indices = new T.Uint16BufferAttribute(new Uint16Array(attr.count * 4), 4)
  const weights = new T.Float32BufferAttribute(new Float32Array(attr.count * 4), 4)
  function distance(start, direction, length) {
    radial.subVectors(at, start)
    return radial.addScaledVector(direction, -T.MathUtils.clamp(radial.dot(direction), 0, length)).length()
  }
  for (let i = 0; i < attr.count; i++) {
    at.fromBufferAttribute(attr, i)
    const h = distance(root, upper, a),
      k = distance(bend, lower, b)
    // Bind through the bend, including its chitin and metal bindings.
    // The upper mechanical hinge sits above the moving crank.
    let top = smoothstep(k - h, -0.061, 0.061)
    if (mechanical) top = 1 - smoothstep(root.y - at.y, -0.014, 0.054) * (1 - top)
    const pad = (1 - top) * (1 - smoothstep(at.y, 0.124, 0.236))
    indices.setXYZW(i, 0, 1, 2, 0)
    weights.setXYZW(i, top, 1 - top - pad, pad, 0)
  }
  geometry.setAttribute('skinIndex', indices)
  geometry.setAttribute('skinWeight', weights)
  const mesh = new T.SkinnedMesh(geometry, material)
  const hip = new T.Bone(),
    joint = new T.Bone(),
    ankle = new T.Bone()
  hip.position.copy(root)
  joint.position.copy(bend)
  ankle.position.copy(foot)
  mesh.add(hip, joint, ankle)
  mesh.bind(new T.Skeleton([hip, joint, ankle]))
  mesh.boundingSphere = new T.Sphere(root.clone(), a + b + 0.42)
  mesh.name = 'Stilt'
  let previous, fromX, fromZ, x, z, raised, lastX, lastZ, lastStride
  function solve(body, stride, pace, boundary) {
    const c = cos(body.rotation.y + yaw),
      s = sin(body.rotation.y + yaw)
    const size = body.scale.x
    const px = body.position.x,
      pz = body.position.z
    let goalX = px + size * (c * foot.x + s * foot.z)
    let goalZ = pz + size * (c * foot.z - s * foot.x)
    const phase = (stride + offset) % (2 * PI)
    const swing = phase < PI && pace > 0.012
    const lift = swing ? 0.133 * pace * sin(phase) ** 2 : 0
    // Aim for mid-stance using the velocity per radian of the gait
    // cycle. A cut, skipped frame or idle pose cancels the prediction.
    const delta = stride - lastStride
    const reset = x === undefined || previous !== boundary.room || pace <= 0.012
    if (!reset && swing && delta > 0 && delta < 0.32) {
      const vx = goalX - lastX,
        vz = goalZ - lastZ
      const factor = Math.min(
        1.37 / delta,
        ((mechanical ? 0.131 : 0.279) * size) / Math.max(1e-8, Math.hypot(vx, vz)),
      )
      lastX = goalX
      lastZ = goalZ
      goalX += vx * factor
      goalZ += vz * factor
    } else {
      lastX = goalX
      lastZ = goalZ
    }
    lastStride = stride
    // Keep it inside the same arc
    // as the glass, including in the broad backward stride of a spinner.
    if (boundary.room === 'hall') {
      const d = Math.hypot(goalX / 1.316, Math.min(0, goalZ) / 0.98)
      if (d > 1) {
        goalX /= d
        goalZ /= d
      }
    }
    if (reset) {
      x = goalX
      z = goalZ
      raised = false
    }
    previous = boundary.room
    if (swing) {
      if (!raised) {
        fromX = x
        fromZ = z
      }
      const u = smoothstep(phase, 0, PI)
      x = lerp(fromX, goalX, u)
      z = lerp(fromZ, goalZ, u)
    }
    raised = swing
    const tx = (x - px) / size,
      tz = (z - pz) / size
    const dx = c * tx - s * tz - foot.x,
      dz = s * tx + c * tz - foot.z
    const reach = Math.max(1, Math.hypot(dx, dz) / excursion)
    ankle.position.set(foot.x + dx / reach, foot.y + lift, foot.z + dz / reach)
    axis.subVectors(ankle.position, root)
    const length = axis.length()
    axis.normalize()
    radial.copy(upper).addScaledVector(axis, -upper.dot(axis)).normalize()
    const projected = (a * a - b * b + length * length) / (2 * length)
    const height = Math.sqrt(Math.max(0, a * a - projected * projected))
    joint.position.copy(root).addScaledVector(axis, projected).addScaledVector(radial, height)
    hip.quaternion.setFromUnitVectors(upper, at.subVectors(joint.position, root).normalize())
    joint.quaternion.setFromUnitVectors(lower, at.subVectors(ankle.position, joint.position).normalize())
  }
  return { mesh, solve }
}
