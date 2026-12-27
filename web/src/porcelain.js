import * as T from 'three'

const { PI, cos, sin } = Math
const sides = [-1, 1]
const wax = 0xffecd4,
  kohl = 0x1e1228,
  cobalt = 0x224165,
  vermilion = 0xa72740

// All tethers are one draw. Compute their end points in the local space
// of the shell, so that a turntable, parent scale or animation cannot part
// them from the brass eyes. Positive Y runs along a cord from foot to hand.
export function rigging(body, fixtures, surface) {
  const geometry = new T.CylinderGeometry(0.004, 0.006, 1, 6, 1, true)
  const uv = geometry.attributes.uv
  const color = new T.Color(0xf8d598)
  const rgb = new T.Float32BufferAttribute(new Float32Array(uv.count * 3), 3)
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 4 + uv.getX(i))
    rgb.setXYZ(i, color.r, color.g, color.b)
  }
  geometry.setAttribute('color', rgb)
  const strings = new T.InstancedMesh(geometry, surface, fixtures.length)
  strings.instanceMatrix.setUsage(T.DynamicDrawUsage)
  fixtures.forEach(([a, b], i) => {
    a.name = 'Thread foot:' + i
    b.name = 'Thread top:' + i
  })
  strings.name = 'Marionette threads'
  strings.frustumCulled = false
  body.add(strings)
  const up = new T.Vector3(0, 1, 0),
    x = new T.Vector3(),
    y = new T.Vector3()
  const matrix = new T.Matrix4(),
    rotation = new T.Quaternion(),
    scale = new T.Vector3(1, 1, 1)
  function anchor(point, result) {
    result.set(0, 0, 0)
    for (let o = point; o !== body; o = o.parent) {
      o.updateMatrix()
      result.applyMatrix4(o.matrix)
    }
  }
  return () => {
    for (let i = 0; i < fixtures.length; i++) {
      const [a, b] = fixtures[i]
      anchor(a, x)
      anchor(b, y)
      y.sub(x)
      scale.y = y.length()
      x.addScaledVector(y, 0.5)
      rotation.setFromUnitVectors(up, y.normalize())
      strings.setMatrixAt(i, matrix.compose(x, rotation, scale))
    }
    strings.instanceMatrix.needsUpdate = true
    strings.boundingSphere = null
    strings.boundingBox = null
  }
}

// A mourning mask, a bell skirt and a two-bar control. The brow carries
// its family crest above a ceramic shell. Leg-less specimens float below
// the same control and retain the same upper-body attachments.
export function porcelain({
  joint,
  body,
  anatomy,
  pose,
  moves,
  gaze,
  panel,
  bake,
  orb,
  eye,
  glint,
  jewel,
  sweep,
  ring,
  brooch,
  hide,
  plate,
  fire,
  brass,
  surface,
}) {
  const head = joint(body, 0, 1.525, 0.037)
  gaze(head)
  const mouth = joint(head, 0, -0.183, 0.209)
  const shell = anatomy.head === 'orb'
  const faceless = anatomy.head === 'none'
  const eyes = anatomy.eyes ?? 2
  const control = joint(body, 0, 2.573, 0)
  control.name = 'Crossbar'
  const fixtures = []
  moves.push((t, b, m) => {
    control.rotation.z = 0.153 * sin(t * 1.67) + 0.129 * pose.playing * sin(t * 4.11)
    control.rotation.y = 0.172 * sin(t * 0.71)
    control.position.y = 2.573 + 0.042 * b + 0.18 * m
  })
  for (const [x, z, r] of [
    [1.143, 0, 0.041],
    [0, 0.712, 0.032],
  ]) {
    sweep(
      control,
      plate,
      [
        [-x, 0, -z],
        [0, 0, 0],
        [x, 0, z],
      ],
      [r, 1.29 * r, r],
    )
    for (const s of sides) {
      orb(control, brass, x * s, 0, z * s, 0.074)
      jewel(control, fire, x * s, 0, z * s, 0.04, 0.113, 0, true)
    }
  }
  orb(control, brass, 0, 0.063, 0, 0.139, 0.034, 0.139)
  ring(control, brass, 0, 0.19, 0, 0.123, 0.021)
  // The ceramic shell is wider at the temples and flares at the cheek.
  if (faceless) {
    jewel(head, plate, 0, -0.012, 0, 0.284, 0.323)
    ring(head, brass, 0, 0, 0.119, 0.243, 0.027)
    brooch(head, 0, -0.027, 0.203, 0.124)
  } else if (shell) {
    orb(head, plate, 0, 0, 0, 0.256)
    ring(head, brass, 0, 0, 0.087, 0.243, 0.031)
    jewel(head, fire, 0, 0.031, 0.24, 0.048, 0.079, 0, true)
  } else {
    const mask = panel(44, 23, (u, v) => {
      const a = PI * 2 * u,
        r = sin(PI * v) ** 0.59
      return [0.274 * sin(a) * r * (0.73 + 0.45 * v), -0.349 + 0.694 * v, 0.249 * r * cos(a) + 0.008]
    })
    bake(head, mask, wax, false, 14)
    // Painted chin, three gilded seams and a divided beak.
    for (const s of sides) {
      sweep(
        head,
        cobalt,
        [
          [s * 0.212, 0.198, 0.086],
          [s * 0.222, 0.096, 0.142],
          [s * 0.19, -0.005, 0.177],
          [s * 0.114, -0.106, 0.227],
          [s * 0.065, -0.194, 0.197],
        ],
        [0.015, 0.057, 0.039, 0.017, 0.002],
      )
      sweep(
        head,
        brass,
        [
          [s * 0.171, 0.224, 0.124],
          [s * 0.174, 0.141, 0.182],
          [s * 0.137, 0.104, 0.211],
          [s * 0.079, 0.093, 0.239],
          [0, 0.042, 0.268],
        ],
        [0.008, 0.014, 0.017, 0.013, 0.008],
      )
      jewel(head, vermilion, s * 0.157, -0.085, 0.211, 0.024, 0.054, s * -0.17)
      orb(head, cobalt, s * 0.247, 0.022, 0, 0.047, 0.124, 0.095)
      ring(head, brass, s * 0.244, -0.137, 0.061, 0.071, 0.011)
      jewel(head, fire, s * 0.244, -0.235, 0.06, 0.021, 0.051, 0, true)
    }
    sweep(
      head,
      wax,
      [
        [0, 0.124, 0.212],
        [0, -0.016, 0.263],
        [0, -0.07, 0.293],
      ],
      [0.038, 0.029, 0.008],
    )
    orb(head, vermilion, 0, -0.165, 0.221, 0.053, 0.019, 0.016)
    jewel(head, kohl, 0, -0.224, 0.183, 0.022, 0.045)
    jewel(head, brass, 0, 0.187, 0.216, 0.047, 0.077)
    jewel(head, fire, 0, 0.184, 0.236, 0.024, 0.042, 0, true)
  }
  if (eyes) for (const s of sides) eye(head, s * 0.102, 0.019, faceless ? 0.241 : 0.236, 0.074, s * 0.21)
  // A double neck ring, fluted ceramic corslet and velvet skirting.
  orb(body, plate, 0, 1.125, 0, 0.289, 0.241, 0.205)
  orb(body, hide, 0, 0.985, 0, 0.239, 0.253, 0.207)
  for (let i = 0; i < 3; i++)
    ring(body, i === 1 ? vermilion : brass, 0, 1.187 + 0.037 * i, 0, 0.352 - 0.064 * i, 0.023, PI / 2)
  ring(body, brass, 0, 0.891, 0, 0.218, 0.019, PI / 2)
  brooch(body, 0, 1.028, 0.204, 0.082)
  for (let i = 0; i < 12; i++) {
    const a = (2 * PI * i) / 12
    const skirt = panel(10, 12, (u, v) => {
      const b = a + (u - 0.5) * 0.51
      const r = 0.172 + 0.273 * v + 0.046 * sin(PI * u) * v
      return [r * sin(b), 0.886 - v * (0.317 + 0.114 * sin(PI * u)), r * cos(b)]
    })
    bake(body, skirt, i % 2 ? cobalt : wax, false, i % 2 ? 8 : 6)
    jewel(body, brass, 0.473 * sin(a), 0.521, 0.473 * cos(a), 0.026, 0.061)
  }
  for (const s of sides) {
    const shoulder = joint(body, s * 0.305, 1.121, 0)
    orb(shoulder, brass, 0, 0, 0, 0.101)
    fixtures.push([joint(shoulder, 0, 0.067, 0), joint(control, s * 0.362, 0, 0)])
    if (anatomy.arms !== 0) {
      shoulder.name = 'Arm:' + s
      const elbow = joint(shoulder, s * 0.317, -0.257, 0)
      elbow.name = 'Porcelain elbow:' + s
      const wrist = joint(elbow, s * 0.279, -0.128, 0.175)
      sweep(
        shoulder,
        wax,
        [
          [0, 0, 0],
          [s * 0.11, -0.084, 0],
          [s * 0.26, -0.21, 0],
          [s * 0.317, -0.257, 0],
        ],
        [0.043, 0.096, 0.053, 0.046],
      )
      orb(elbow, brass, 0, 0, 0, 0.065)
      sweep(
        elbow,
        cobalt,
        [
          [0, 0, 0],
          [s * 0.111, -0.051, 0.075],
          [s * 0.279, -0.128, 0.175],
        ],
        [0.041, 0.079, 0.045],
      )
      orb(wrist, brass, 0, 0, 0, 0.054)
      orb(wrist, wax, s * 0.049, 0, 0.039, 0.075, 0.039, 0.09)
      for (let j = 0; j < 4; j++) {
        const z = 0.14 - j * 0.046
        sweep(
          wrist,
          wax,
          [
            [s * 0.056, 0, z],
            [s * 0.163, -0.009, z],
            [s * (0.211 - 0.013 * j), -0.079, z],
          ],
          [0.021, 0.018, 0.008],
        )
      }
      fixtures.push([wrist, joint(control, s * 1.143, 0, 0)])
      moves.push((t, b, m) => {
        shoulder.rotation.z =
          s * (0.22 + 0.16 * sin(1.71 * t + s) + 0.324 * pose.friendly - 0.649 * pose.sleeping)
        elbow.rotation.z = s * (0.54 + 0.34 * sin(2 * t + s) + 0.591 * m + 0.33 * pose.playing * sin(t * 6))
        wrist.rotation.z = -s * (0.189 + 0.309 * cos(t * 2.7 + s))
      })
    }
    const pairs = (anatomy.legs ?? 2) / 2
    for (let i = 0; i < pairs; i++) {
      const z = pairs === 1 ? 0 : 0.18 - i * 0.36
      const knee = joint(body, s * 0.157, 0.388, z)
      knee.name = 'Leg:' + s + ':' + i
      sweep(
        body,
        plate,
        [
          [s * 0.108, 0.759, z],
          [s * 0.14, 0.55, z],
          [s * 0.157, 0.388, z],
        ],
        [0.091, 0.098, 0.064],
      )
      orb(knee, brass, 0, 0, 0, 0.074)
      sweep(
        knee,
        wax,
        [
          [0, 0, 0],
          [s * 0.021, -0.11, 0],
          [s * 0.026, -0.283, 0.018],
        ],
        [0.046, 0.078, 0.045],
      )
      orb(knee, plate, s * 0.026, -0.321, 0.09, 0.079, 0.063, 0.133)
      jewel(knee, brass, s * 0.028, -0.265, 0.142, 0.037, 0.046)
      moves.push((t) => {
        knee.rotation.x =
          -0.028 +
          0.067 * sin(1.6 * t + s) +
          s * 0.61 * (pose.patrolling + pose.playing) * sin(4.79 * t + i * PI)
        // The long porcelain shoe rolls on its ellipsoid as the knee bends.
        // Use the rotated support radius, including the offset of its toe.
        const c = Math.cos(knee.rotation.x),
          q = Math.sin(knee.rotation.x)
        knee.position.y = Math.max(0.388, 0.321 * c + 0.09 * q + Math.hypot(0.063 * c, 0.133 * q) + 0.003)
      })
    }
  }
  if (anatomy.tail === 'cable') {
    joint(body, 0, 0.921, -0.099).name = 'Tail mount'
    sweep(
      body,
      kohl,
      [
        [0, 0.921, -0.099],
        [-0.162, 0.669, -0.538],
        [0.337, 0.218, -0.491],
        [0.683, 0.381, -0.72],
        [0.34, 0.616, -0.82],
      ],
      [0.04, 0.037, 0.029, 0.026, 0.015],
    )
    orb(body, brass, 0.34, 0.616, -0.82, 0.047)
  }
  const fastening = joint(head, 0, 0.236, -0.093)
  fixtures.push([fastening, joint(control, 0, 0, -0.375)])
  glint(head, 0, 0.124, 0.279, 0.294)
  moves.push(rigging(body, fixtures, surface))
  return mouth
}
