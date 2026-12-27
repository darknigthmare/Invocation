import * as T from 'three'

const { smoothstep, clamp, lerp } = T.MathUtils

// Absolute targets keep the shader compatible with the wing folds. Rebuild
// vertex normals once here so specular highlights follow the moving muscles.
export function shape(geometry, offset, name) {
  const flex = geometry.attributes.position.clone()
  const point = new T.Vector3()
  for (let i = 0; i < flex.count; i++) {
    point.fromBufferAttribute(flex, i)
    offset(point, i)
    flex.setXYZ(i, point.x, point.y, point.z)
  }
  const posed = new T.BufferGeometry()
  posed.setAttribute('position', flex)
  posed.setIndex(geometry.index)
  posed.computeVertexNormals()
  if (name) flex.name = name
  geometry.morphAttributes.position ??= []
  geometry.morphAttributes.normal ??= []
  geometry.morphAttributes.position.push(flex)
  geometry.morphAttributes.normal.push(posed.attributes.normal)
}

export function inhale(geometry, quadruped) {
  shape(geometry, (p) => {
    // Keep the collar, waist and rear pelvis anchored.
    const rib = quadruped ? (p.z - 0.26) / 0.38 : (p.y - 0.43) / 0.217
    const weight = Math.exp(-rib * rib)
    p.x *= 1 + 0.074 * weight
    if (quadruped) p.y += 0.072 * p.y * weight
    else p.z += 0.021 * weight * smoothstep(p.z, -0.19, 0.25)
  })
}

// The muscle belly thickens as the elbow folds. Do not slide the
// attachment at the shoulder or the tendon that meets the forearm.
export function flexArm(geometry) {
  const elbow = new T.Vector3(0.213, -0.343, -0.05)
  const axis = elbow.clone().normalize(),
    length = elbow.length()
  const radial = new T.Vector3()
  shape(
    geometry,
    (p) => {
      const t = p.dot(axis) / length
      if (t < 0.26 || t > 0.97) return
      radial.copy(p).addScaledVector(axis, -t * length)
      const weight =
        smoothstep(t, 0.26, 0.54) *
        (1 - smoothstep(t, 0.58, 0.97)) *
        (1 - smoothstep(radial.length(), 0.119, 0.17))
      const strain = 0.08 + 0.21 * smoothstep(radial.z, -0.058, 0.061)
      p.addScaledVector(radial, weight * strain)
    },
    'Biceps',
  )
}

export function bindLeg(geometry, material, { x, z, knee, ankle, toe, back, contact, length = 1 }) {
  // The shorter pocket rigs share the stance solver. Scale the skin
  // transition as well as both segments, leaving the planted pad rigid.
  const origin = new T.Vector3(x, 0.96 * length, z)
  const bend = new T.Vector3(...knee)
  const heel = new T.Vector3(...ankle)
  const upper = bend.clone().sub(origin),
    lower = heel.clone().sub(bend)
  const a = upper.length(),
    b = lower.length()
  upper.normalize()
  lower.normalize()
  const { position } = geometry.attributes
  const sole = []
  let soleHeight = Infinity
  const indices = new T.Uint16BufferAttribute(new Uint16Array(4 * position.count), 4)
  const weights = new T.Float32BufferAttribute(new Float32Array(4 * position.count), 4)
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    soleHeight = Math.min(soleHeight, y)
    if (y < 0.09) sole.push(position.getX(i) - heel.x, y - heel.y, position.getZ(i) - heel.z)
    const thigh = smoothstep(y / length, 0.56, 0.73),
      paw = 1 - smoothstep(y / length, 0.216, 0.373)
    indices.setXYZW(i, 0, 1, 2, 0)
    weights.setXYZW(i, thigh, 1 - thigh - paw, paw, 0)
  }
  geometry.setAttribute('skinIndex', indices)
  geometry.setAttribute('skinWeight', weights)
  shape(geometry, (p) => {
    const f = smoothstep(p.y, bend.y, origin.y)
    const t = (p.y / length - 0.821) / 0.122
    const contraction = 0.133 * Math.exp(-t * t)
    p.x += contraction * (p.x - lerp(bend.x, x, f))
    p.z += contraction * (p.z - lerp(bend.z, z, f))
  })
  // Sibling bones in model coordinates make the paw independent of the knee
  // rotation. All three are solved together, before the world transform.
  const mesh = new T.SkinnedMesh(geometry, material)
  const hip = new T.Bone(),
    joint = new T.Bone(),
    foot = new T.Bone()
  hip.position.copy(origin)
  joint.position.copy(bend)
  foot.position.copy(heel)
  mesh.add(hip, joint, foot)
  mesh.bind(new T.Skeleton([hip, joint, foot]))
  mesh.boundingSphere = new T.Sphere(new T.Vector3(x, 0.5, z), 1.25)
  mesh.name = 'Leg:' + (back ? 'rear:' : 'front:') + Math.sign(x)
  const px = x * 1.32,
    pz = toe + 0.072
  const offset = Math.sign(x) * (back ? -1 : 1) > 0 ? 0 : Math.PI
  const axis = new T.Vector3(),
    pole = new T.Vector3(),
    segment = new T.Vector3()
  let anchorX,
    anchorZ,
    anchorYaw,
    fromX,
    fromZ,
    fromYaw,
    swinging = false
  function solve(body, stride, pace, boundary, walk) {
    const c = Math.cos(body.rotation.y),
      s = Math.sin(body.rotation.y)
    const size = body.scale.x
    const phase = walk ? walk.phase + offset / (2 * Math.PI) : 0
    // Derive swing and anchor from the same cycle index, including at a
    // full turn where modulo on radians can round down by one step.
    const step = walk ? (phase - Math.floor(phase)) * 2 * Math.PI : (stride + offset) % (2 * Math.PI)
    const swing = step < Math.PI && (walk != null || pace > 0.01)
    const lift = swing ? 0.122 * (walk ? 1 : pace) * Math.sin(step) ** 2 : 0
    // Lock the support in habitat space, independent of torso yaw. The
    // opposite diagonal pair eases forward during the airborne half-cycle.
    const goalX = body.position.x + size * (c * heel.x + s * heel.z)
    const goalZ = body.position.z + size * (c * heel.z - s * heel.x)
    if (walk) {
      // Plan each stance in world space. A hoof stays at the midpoint of
      // its support interval through bends, stops and low frame rates.
      const mid = Math.floor(phase) + 0.75 - offset / (2 * Math.PI)
      const target = walk.at(mid)
      const a = Math.cos(target.yaw),
        b = Math.sin(target.yaw)
      anchorX = target.x + size * (a * heel.x + b * heel.z)
      anchorZ = target.z + size * (a * heel.z - b * heel.x)
      anchorYaw = target.yaw
      if (swing) {
        const previous = walk.at(mid - 1)
        const f = Math.cos(previous.yaw),
          g = Math.sin(previous.yaw)
        const u = smoothstep(step, 0.1, Math.PI - 0.1)
        anchorX = lerp(previous.x + size * (f * heel.x + g * heel.z), anchorX, u)
        anchorZ = lerp(previous.z + size * (f * heel.z - g * heel.x), anchorZ, u)
        anchorYaw = lerp(previous.yaw, anchorYaw, u)
      }
    } else if (anchorX === undefined || pace <= 0.01) {
      anchorX = goalX
      anchorZ = goalZ
      anchorYaw = body.rotation.y
    }
    if (!walk && swing) {
      if (!swinging) {
        fromX = anchorX
        fromZ = anchorZ
        fromYaw = anchorYaw
      }
      const u = smoothstep(step, 0, Math.PI)
      anchorX = lerp(fromX, goalX + size * s * 0.051 * pace, u)
      anchorZ = lerp(fromZ, goalZ + size * c * 0.051 * pace, u)
      anchorYaw = lerp(fromYaw, body.rotation.y, u)
    }
    swinging = swing
    const targetX = (anchorX - body.position.x) / size,
      targetZ = (anchorZ - body.position.z) / size
    let dx = c * targetX - s * targetZ - heel.x,
      dz = s * targetX + c * targetZ - heel.z
    // Release a planted paw gradually at the reach limit, e.g. a sudden turn.
    const reach = walk ? 1 : Math.max(1, Math.hypot(dx, dz) / 0.21)
    dx /= reach
    dz /= reach
    foot.position.set(heel.x + dx, heel.y + lift + (walk ? 0.001 - soleHeight : 0), heel.z + dz)
    const yaw = anchorYaw - body.rotation.y
    foot.rotation.set(0, yaw, 0)
    const u = px - heel.x,
      v = pz - heel.z
    contact.set(
      foot.position.x + u * Math.cos(yaw) + v * Math.sin(yaw),
      foot.position.z + v * Math.cos(yaw) - u * Math.sin(yaw),
      (lift * body.scale.y) / size,
    )
    boundary.plant(body, foot, contact, lift, u, v, yaw, sole)
    axis.subVectors(foot.position, origin)
    const distance = axis.length()
    axis.normalize()
    pole.copy(upper).addScaledVector(axis, -upper.dot(axis)).normalize()
    const projected = (a * a - b * b + distance * distance) / (2 * distance)
    const height = Math.sqrt(Math.max(0, a * a - projected * projected))
    joint.position.copy(origin).addScaledVector(axis, projected).addScaledVector(pole, height)
    hip.quaternion.setFromUnitVectors(upper, segment.subVectors(joint.position, origin).normalize())
    joint.quaternion.setFromUnitVectors(lower, segment.subVectors(foot.position, joint.position).normalize())
    mesh.morphTargetInfluences[0] = clamp(0.17 + lift * 5.2 + 0.67 * (height - 0.18) + 0.16 * pace, 0, 1)
  }
  return { mesh, solve }
}
