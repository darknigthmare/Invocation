import * as T from 'three'

// A small world-space diffuse cache complements the detailed screen-space
// bounce. Only surfaces inject energy. Empty cells transport it and solid
// cells block it. Lights need not be visible to either the eye or mirror.
export const reflectedRoom = `
  uniform highp sampler3D roomEnergy;
  uniform vec3 roomLower,roomScale;
  uniform float roomStep;
  vec4 bounceAt(vec3 p,vec3 n) {
    if(roomStep<=0.)return vec4(0.,0.,0.,1.);
    vec3 st=(p+n*.54*roomStep-roomLower)*roomScale;
    if(any(lessThan(st,vec3(0.)))||any(greaterThan(st,vec3(1.))))return vec4(0.,0.,0.,1.);
    vec4 s=texture(roomEnergy,st);
    return vec4(s.rgb*s.rgb*4.,1.-s.a*.36);
  }
`
export const reflectedSkin = `
  #include <lights_fragment_end>
  {
    vec3 wp=cameraPosition+(-vViewPosition*mat3(viewMatrix));
    vec4 rebounce=bounceAt(wp,normalize(normal*mat3(viewMatrix)));
    reflectedLight.indirectDiffuse=(reflectedLight.indirectDiffuse+
      rebounce.rgb*diffuseColor.rgb*(1.-metalnessFactor))*rebounce.a;
  }
`

const defaultPlan = {
  lower: [-9, 0, -9],
  upper: [9, 7, 9],
  open: true,
}
const stone = [0.38, 0.349, 0.32],
  floor = [0.295, 0.31, 0.324]
const { min, max, ceil, floor: down, abs, sqrt } = Math
export function diffuseLayout(plan = defaultPlan, fine = false) {
  const { lower, upper, blocks = [], open } = plan
  const extent = upper.map((b, i) => b - lower[i])
  const step = Math.max(fine ? 0.57 : 0.786, ...extent.map((n) => n / 36))
  const [nx, ny, nz] = extent.map((n) => ceil(n / step))
  const size = nx * ny * nz
  const [sx, sy, sz] = extent.map((n, i) => n / [nx, ny, nz][i])
  const [x0, y0, z0] = lower
  const cells = new Uint8Array(size)
  const faces = []
  const index = (x, y, z) => x + nx * (y + ny * z)
  // Blocker bounds are expressed in metres. Include cells intersecting
  // a thin partition even if no cell centre falls inside it.
  for (const [a, b, c, d, e, f] of blocks) {
    for (let z = max(0, down((c - z0) / sz)); z < min(nz, ceil((f - z0) / sz)); ++z)
      for (let y = max(0, down((b - y0) / sy)); y < min(ny, ceil((e - y0) / sy)); ++y)
        for (let x = max(0, down((a - x0) / sx)); x < min(nx, ceil((d - x0) / sx)); ++x)
          cells[index(x, y, z)] = 1
  }
  const weights = new Float32Array(size),
    link = new Int32Array(size * 6).fill(-1)
  const neighbours = [
    [0, -1, 0],
    [0, 1, 0],
    [-1, 0, 0],
    [1, 0, 0],
    [0, 0, -1],
    [0, 0, 1],
  ]
  const material = plan.wall || stone
  const active = []
  for (let z = 0; z < nz; ++z)
    for (let y = 0; y < ny; ++y)
      for (let x = 0; x < nx; ++x) {
        const i = index(x, y, z)
        if (cells[i]) continue
        let count = 0
        for (const [j, [dx, dy, dz]] of neighbours.entries()) {
          const a = x + dx,
            b = y + dy,
            c = z + dz
          const edge = a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz
          const next = index(a, b, c)
          if (!edge && !cells[next]) {
            link[6 * i + count++] = 3 * next
            continue
          }
          if (edge && open && j !== 0) continue
          const rgb = j === 0 && edge ? plan.floor || floor : material
          faces.push({
            i,
            x: x0 + (x + 0.5 + 0.45 * dx) * sx,
            y: y0 + (y + 0.5 + 0.45 * dy) * sy,
            z: z0 + (z + 0.5 + 0.45 * dz) * sz,
            a: -dx,
            b: -dy,
            c: -dz,
            rgb,
          })
        }
        weights[i] = 0.83 / max(count, 4)
        active.push(i)
      }
  function visible(f, dx, dy, dz) {
    const steps = ceil(max(abs(dx) / sx, abs(dy) / sy, abs(dz) / sz) * 1.6)
    for (let k = 1; k < steps; ++k) {
      const t = k / steps
      const x = down((f.x + dx * t - x0) / sx)
      const y = down((f.y + dy * t - y0) / sy)
      const z = down((f.z + dz * t - z0) / sz)
      if (x < 0 || x >= nx || y < 0 || y >= ny || z < 0 || z >= nz) return false
      if (cells[index(x, y, z)]) return false
    }
    return true
  }
  const data = new Uint8Array(4 * size)
  const source = new Float32Array(size * 3)
  let a = new Float32Array(size * 3),
    b = new Float32Array(size * 3)
  const live = new Uint32Array(active)
  for (const f of faces) data[4 * f.i + 3] = min(255, data[4 * f.i + 3] + 54)
  for (let i = 0; i < size; ++i) if (cells[i]) data[4 * i + 3] = 255

  function propagate(sources) {
    source.fill(0)
    for (const f of faces) {
      let r = 0,
        g = 0,
        b = 0
      for (let k = 0; k < sources.length; k++) {
        const s = sources[k]
        const dx = s.x - f.x,
          dy = s.y - f.y,
          dz = s.z - f.z
        const d2 = dx * dx + dy * dy + dz * dz
        const dot = dx * f.a + dy * f.b + dz * f.c
        if (dot <= 0 || d2 >= s.reach2 || !visible(f, dx, dy, dz)) continue
        const rolloff = 1 - d2 / s.reach2
        const e = (dot * rolloff * rolloff) / ((d2 + 0.42) * sqrt(d2 + 0.084))
        r += e * s.tint.r
        g += e * s.tint.g
        b += e * s.tint.b
      }
      const offset = 3 * f.i
      const albedo = f.rgb
      // A linear response allows the light transport from a fixed
      // emitter to be reused across changes of colour and intensity.
      const response = 0.51
      source[offset] += r * albedo[0] * response
      source[offset + 1] += g * albedo[1] * response
      source[offset + 2] += b * albedo[2] * response
    }
    a.set(source)
    for (let n = 0; n < (fine ? 9 : 6); ++n) {
      for (let k = 0; k < live.length; ++k) {
        const i = live[k]
        let r = 0,
          g = 0,
          h = 0
        for (let j = 6 * i; j < 6 * i + 6 && link[j] >= 0; ++j) {
          const m = link[j]
          r += a[m]
          g += a[m + 1]
          h += a[m + 2]
        }
        const o = 3 * i,
          w = weights[i]
        b[o] = source[o] + w * r
        b[o + 1] = source[o + 1] + w * g
        b[o + 2] = source[o + 2] + w * h
      }
      const previous = a
      a = b
      b = previous
    }
    return a
  }
  const compress = (n) => min(255, Math.round(127.5 * sqrt(n)))
  function solve(sources) {
    const lit = propagate(sources)
    for (let i = 0; i < size; ++i) for (let c = 0; c < 3; c++) data[i * 4 + c] = compress(lit[i * 3 + c])
    return data
  }

  // The sanctuary adds the ritual's changing glow to fixed lights.
  // Cache two independent responses. Even with variable tint, neither
  // visibility nor diffusion changes until a light moves or an arch opens.
  let fixed, previous, response, origin
  function relight(fixtures, stamp, lamp) {
    if (previous !== stamp || !fixed) {
      fixed = propagate(fixtures).slice()
      previous = stamp
    }
    const position = [lamp.x, lamp.y, lamp.z, lamp.reach2].join('|')
    if (origin !== position) {
      response = propagate([{ ...lamp, tint: { r: 1, g: 1, b: 1 } }]).slice()
      origin = position
    }
    const { r, g, b } = lamp.tint
    for (let i = 0; i < size; ++i) {
      const o = 3 * i,
        k = 4 * i
      data[k] = compress(fixed[o] + r * response[o])
      data[k + 1] = compress(fixed[o + 1] + g * response[o + 1])
      data[k + 2] = compress(fixed[o + 2] + b * response[o + 2])
    }
    return data
  }
  return { nx, ny, nz, size, lower, extent, step, data, cells, solve, relight, index }
}

// Only one grid is resident per viewport. Switching maps discards the old
// one. Quantise the dynamic sources, not the camera. Turning and moving the
// eye never force another solve and the mirror sees the same field.
export function lightCache() {
  const uniforms = {
    roomEnergy: { value: null },
    roomLower: { value: new T.Vector3() },
    roomScale: { value: new T.Vector3() },
    roomStep: { value: 0 },
  }
  let world, grid, level, plan, stamp, revision, signature
  const p = new T.Vector3(),
    sources = [],
    lamps = []
  function reset() {
    uniforms.roomEnergy.value?.dispose()
    uniforms.roomEnergy.value = null
    uniforms.roomStep.value = 0
    world = grid = plan = null
    stamp = signature = undefined
  }
  function hash(lights, key = 0) {
    for (const s of lights) {
      const t = s.tint
      for (const value of [s.x, s.y, s.z, s.reach2, t.r, t.g, t.b])
        key = (Math.imul(key, 31) + Math.round(value * 7)) | 0
    }
    return key
  }
  function update(scene, lights, options, q, cinema, time) {
    if (!options.indirect || !cinema || q < 1 || scene.userData.diffusion === false) {
      if (grid) reset()
      return 0
    }
    const fine = q >= 1.25
    const layout = scene.userData.diffusion || defaultPlan
    const fixtures = layout.fixtures || []
    sources.length = 0
    let j = 0
    for (const light of lights) {
      if (!light.isPointLight && !light.isSpotLight) continue
      if (light.intensity <= 0) continue
      const item = (lamps[j++] ??= { tint: new T.Color() })
      light.getWorldPosition(p)
      item.x = p.x
      item.y = p.y
      item.z = p.z
      item.reach2 = (light.distance || 12) ** 2
      item.tint.copy(light.color).multiplyScalar(light.intensity)
      sources.push(item)
    }
    if (!sources.length && !fixtures.length) {
      if (grid) reset()
      return 0
    }
    if (scene !== world || level !== fine || layout !== plan || revision !== layout.revision) {
      reset()
      world = scene
      plan = layout
      revision = layout.revision
      level = fine
      grid = diffuseLayout(plan, fine)
      const tex = new T.Data3DTexture(grid.data, grid.nx, grid.ny, grid.nz)
      tex.format = T.RGBAFormat
      tex.magFilter = tex.minFilter = T.LinearFilter
      tex.generateMipmaps = false
      uniforms.roomEnergy.value = tex
      uniforms.roomLower.value.fromArray(grid.lower)
      uniforms.roomScale.value.fromArray(grid.extent)
      const v = uniforms.roomScale.value
      v.set(1 / v.x, 1 / v.y, 1 / v.z)
      uniforms.roomStep.value = grid.step
    }
    if (stamp !== undefined && time > stamp && time - stamp < 0.124 && !options.freeze) return grid.size
    const base = hash(fixtures)
    const key = hash(sources, base)
    if (signature !== key) {
      signature = key
      if (j === 1 && fixtures.length) grid.relight(fixtures, base, sources[0])
      else grid.solve(sources.concat(fixtures))
      uniforms.roomEnergy.value.needsUpdate = true
    }
    stamp = time
    return grid.size
  }
  return { uniforms, update, dispose: reset }
}
