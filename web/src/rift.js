import { causeways } from './causeway.js'
import { levelFor, openSides } from './levels.js'
import * as T from 'three'
import { glowMap, sigil } from './hall-art.js'
import { addSky, noiseMap } from './rift-sky.js'
import { masonry } from './rift-masonry.js'

const realms = {
  void: {
    id: 0,
    seed: 412,
    zenith: 0x100b2c,
    horizon: 0x8560ba,
    glow: 0x9652ff,
    sun: 0xe9ceff,
    crystal: 0x925cfc,
  },
  inferno: {
    id: 1,
    seed: 1007,
    zenith: 0x21091b,
    horizon: 0xc23a2a,
    glow: 0xff5110,
    sun: 0xffbd5a,
    crystal: 0xff4103,
  },
  frost: {
    id: 2,
    seed: 322,
    zenith: 0x071637,
    horizon: 0x4984bd,
    glow: 0x35ebfa,
    sun: 0xc9fcff,
    crystal: 0x8bfaff,
  },
}
const pi = Math.PI
const sides = [-1, 1]
const rock = 0x545365,
  iron = 0x26202e,
  trim = 0x9f682d,
  pale = 0x887d81

function amber(uniforms) {
  // A cut crystal with an inclusion under the surface. The two planes
  // sample different depths as the player moves around the stone.
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `
    varying vec3 localPos, eye, facet;
    void main() {
      localPos=position/.285;
      vec4 view=modelViewMatrix*vec4(position,1.);
      eye=-view.xyz;
      facet=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    uniform sampler2D clouds;
    uniform float time;
    varying vec3 localPos, eye, facet;
    void main() {
      vec3 v=normalize(eye);
      vec3 ray=reflect(-v,facet);
      float rim=pow(1.-clamp(dot(v,facet),0.,1.),2.);
      float stripe=sin(dot(ray, vec3(7.,4.,3.))+.5);
      float edge=min(min(abs(localPos.x),abs(localPos.z)),abs(localPos.y));
      vec2 uv=vec2(localPos.x+.5*localPos.z,localPos.y);
      float dust=texture2D(clouds,.26*uv+ray.xy*.12+time*.03).r;
      float fissure=abs(sin((dust+.42*uv.y)*11.+time*.7));
      float veins=.013/(fissure+.018);
      float light=.25+.75*smoothstep(-1.,1.,stripe);
      vec3 color=mix(vec3(.12,.008,.001),vec3(2.,.54,.02),dust*light+rim*.32);
      float core=exp(-2.6*length(uv+ray.xy*.16));
      color+=vec3(4.,.78,.08)*core*(1.+veins*3.);
      color+=vec3(2.8,1.51,.49)*(veins+.62*exp(-edge*160.)+pow(max(0.,stripe),45.));
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
}

function sparks(scene, random, flare) {
  // One short-lived particle system, reused for all three pickups.
  const velocities = new Float32Array(96 * 3)
  for (let i = 0; i < velocities.length; i += 3) {
    const a = 2 * pi * random()
    const r = 0.2 + random() * 0.94
    velocities[i] = Math.sin(a) * r
    velocities[i + 1] = random() * 2.2 - 0.5
    velocities[i + 2] = Math.cos(a) * r
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(velocities, 3))
  const material = new T.PointsMaterial({
    color: 0xffbb55,
    map: flare,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const cloud = new T.Points(geometry, material)
  cloud.visible = false
  scene.add(cloud)
  let origin, start
  return {
    pop(node, time) {
      origin = node.group.position.clone()
      start = time
      cloud.visible = true
    },
    update(time, motion) {
      if (!cloud.visible) return
      const t = time - start
      if (!motion || t < 0 || t > 0.85) {
        cloud.visible = false
        return
      }
      cloud.position.copy(origin)
      cloud.position.y -= 1.5 * t * t
      cloud.scale.setScalar(t)
      material.size = 0.14 - 0.14 * t
      material.opacity = 1 - t
    },
  }
}

function collectible(scene, x, z, index, flare, material, height) {
  const y = 1.48
  const group = new T.Group()
  group.position.set(x, y, z)
  scene.add(group)
  const shard = new T.OctahedronGeometry(0.285)
  const shell = new T.Mesh(shard, material)
  shell.scale.y = 1.93
  group.add(shell)
  const wire = new T.LineSegments(
    new T.EdgesGeometry(shard),
    new T.LineBasicMaterial({ color: 0xffefb4, toneMapped: false }),
  )
  wire.scale.set(1.34, 2.52, 1.34)
  group.add(wire)
  const hoop = new T.Mesh(
    new T.TorusGeometry(0.493, 0.012, 6, 56),
    new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.2, 0.26) }),
  )
  group.add(hoop)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: flare,
      color: 0xffb835,
      opacity: 0.55,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  halo.scale.set(2.62, 3.36, 1)
  group.add(halo)
  const shaft = halo.clone()
  // The shaft is the landmark seen over the haze from the previous island.
  shaft.scale.set(0.36 * (height / 6.6), height, 1)
  group.add(shaft)
  const update = (t) => {
    group.position.y = y + 0.083 * Math.sin(t * 1.94 + index)
    group.rotation.y = t * 0.82
    wire.rotation.y = t * 0.51
    hoop.rotation.x = 1.15 + 0.34 * Math.sin(t * 1.34 + index)
  }
  return { x, y, z, group, update }
}

function driftingMotes(scene, uniforms, rand, back) {
  const stars = []
  const depth = 26 - back,
    count = Math.round(35 * depth)
  for (let i = 0; i < count; i++) stars.push(rand() * 34 - 17, rand() * 12, rand() * depth - 15 + back)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      uniform int realm;
      varying float fade;
      void main(){
        float phase=fract(position.x*53.67);
        vec3 p=position;
        float speed=realm==2?-.89:(realm==1?.91:.21);
        p.y=mod(p.y+time*speed*(.64+phase),12.)-3.;
        p.x+=sin(time*.95+position.y)*(.24+phase);
        p.z+=cos(time*.4+phase*6.)*.37;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(34./max(1.,-v.z)*(.39+phase),1.,16.);
        fade=(.66+.23*sin(time*2.7+phase*26.))*smoothstep(.1,2.,-v.z);
      }
    `,
    fragmentShader: `
      varying float fade;
      uniform vec3 sun;
      void main(){
        gl_FragColor=vec4(sun,(1.-smoothstep(.04,.5,distance(gl_PointCoord,vec2(.5))))*fade);
      }
    `,
  })
  const points = new T.Points(geo, material)
  points.frustumCulled = false
  scene.add(points)
}

export function createRift(theme = 'void', forks = false) {
  const palette = Object.hasOwn(realms, theme) ? realms[theme] : realms.void
  const { id, crystal } = palette
  const level = levelFor(theme, forks)
  const { islands, paths, loot, arches, vista } = level
  // The original scenery surrounds a small junction. Longer plans push the
  // horizon back and recentre it, the junction keeps its first composition.
  const back = vista + 18,
    middle = back / 2,
    grown = -back / 2
  let seed = palette.seed
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const scene = new T.Scene()
  const noise = noiseMap(random),
    flare = glowMap(),
    seal = sigil(random)
  const uniforms = {
    clouds: { value: noise },
    time: { value: 0 },
    realm: { value: id },
    zenith: { value: new T.Color(palette.zenith) },
    horizon: { value: new T.Color(palette.horizon) },
    glow: { value: new T.Color(palette.glow) },
    sun: { value: new T.Color(palette.sun) },
  }
  const { add, box, pillar, rod, ring, finish } = masonry(scene, uniforms)
  scene.add(new T.HemisphereLight(palette.sun, palette.glow, 1.6))
  const key = new T.DirectionalLight(palette.sun, 2.8)
  key.position.set(-5, 9, -4)
  scene.add(key)
  addSky(scene, uniforms, random)

  function halo(x, y, z, w, h, color, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: flare,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.set(w, h, 1)
    scene.add(sprite)
  }
  function inscription(x, z, w, color) {
    const glyph = new T.Mesh(
      new T.PlaneGeometry(w, w),
      new T.MeshBasicMaterial({
        map: seal,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.86,
      }),
    )
    glyph.rotation.x = -pi / 2
    glyph.position.set(x, 0.023, z)
    scene.add(glyph)
  }

  // Stone platforms with staggered radial joints. The inverted rock needles
  // are visible from the opposite island and continue beneath the fog.
  function island(x, z, role) {
    // Keep the hidden base cap off the exact horizontal camera plane at
    // spawn. SwiftShader clips centred triangle fans poorly at w = 0.
    pillar(x, -0.34, z + 0.009, 3.16, 0.6, iron, 3.28, 48)
    pillar(x, -0.98, z, 2.56, 0.86, rock, 3.07, 24)
    pillar(x, -2.36, z, 1.18, 2.12, iron, 2.76, 16)
    for (let i = 0; i < 23; i++) {
      const a = (i / 23) * 2 * pi,
        h = 1.65 + random() * 3.24
      const xx = x + 2.42 * Math.cos(a),
        zz = z + 2.42 * Math.sin(a)
      pillar(
        xx,
        -0.34 - h / 2,
        zz,
        0.07,
        h,
        rock,
        0.38 + random() * 0.46,
        5,
        0,
        [random() * 0.56 - 0.28, 0, random() * 0.56 - 0.28],
        0.75,
      )
    }
    for (const [inner, outer, count] of [
      [0, 1.03, 9],
      [1.08, 1.97, 16],
      [2.03, 3.19, 24],
    ]) {
      const theta = (2 * pi) / count
      for (let i = 0; i < count; i++) {
        const slab = new T.RingGeometry(inner, outer, 3, 3, theta * i + 0.004, theta - 0.008)
        add(slab, x, 0, z, rock, 0, [-pi / 2, 0, 0], 0.52 + random() * 0.52)
      }
    }
    for (const r of [1.052, 2, 3.16]) ring(x, -0.006, z, r, 0.026, trim)
    if (role === 'loot') {
      pillar(x, 0.065, z, 0.71, 0.13, iron, 0.63, 16)
      pillar(x, 0.165, z, 0.58, 0.063, pale, 0.61, 16)
      ring(x, 0.218, z, 0.51, 0.024, trim)
      inscription(x, z, 3.69, 0xffac34)
    } else if (role === 'way') {
      // Crossroads stay bare at the centre, an inlaid compass marks them.
      for (const r of [0.44, 1.52]) ring(x, 0.006, z, r, 0.022, trim)
      inscription(x, z, 2.52, palette.crystal)
    } else inscription(x, z, 3.79, palette.crystal)
  }
  for (const [i, [x, z]] of islands.entries())
    island(x, z, i === 0 ? 'spawn' : loot.includes(i) ? 'loot' : 'way')

  function crystalSpire(x, y, z, h, spread = 0) {
    const tilt = [spread * (random() - 0.5), 0, spread * (random() - 0.5)]
    const g = new T.OctahedronGeometry(1).scale(0.158 * h, h * 0.64, 0.14 * h)
    g.translate(0, h * 0.36, 0)
    add(g, x, y, z, crystal, 2, tilt, 0.75 + random() * 0.67)
  }
  function beacon(x, z, size = 1) {
    const h = 0.74 * size
    pillar(x, -0.14, z, 0.079, 0.52, iron, 0.223, 8)
    pillar(x, h * 0.5, z, 0.254, h, iron, 0.152, 8)
    pillar(x, h * 0.8, z, 0.179, 0.033, trim, 0.184, 8, 1)
    pillar(x, h, z, 0.243, 0.12, trim, 0.23, 8, 1)
    pillar(x, h + 0.066, z, 0.223, 0.039, iron, 0.221, 8, 1)
    pillar(x, h + 0.09, z, 0.154, 0.02, crystal, 0.164, 8, 3)
    pillar(x, 0.156, z, 0.263, 0.077, trim, 0.229, 8, 1)
    crystalSpire(x, h + 0.084, z, 0.52 * size)
    halo(x, h + 0.22, z, 1.52, 1.86, palette.glow, 0.74)
  }
  for (const { x, z, dx, dz, length } of paths) {
    const yaw = Math.atan2(dx, dz)
    const at = (along, across) => [x + dx * along - dz * across, z + dz * along + dx * across]
    const len = length - 5.06
    const n = Math.ceil(len / 0.64)
    const [cx, cz] = at(length * 0.5, 0)
    box(cx, -0.34, cz, 3.04, 0.47, len, iron, [0, yaw, 0])
    for (let i = 0; i < n; i++) {
      const along = 2.53 + ((i + 0.5) * len) / n
      for (const side of sides) {
        const [px, pz] = at(along, side * 0.742)
        box(px, -0.079, pz, 1.466, 0.14, len / n - 0.019, rock, [0, yaw, 0], 0, 0.57 + 0.35 * random())
        const [ix, iz] = at(along, side * 1.21)
        box(ix, -0.006, iz, 0.08, 0.011, 0.08, trim, [0, yaw + pi / 4, 0], 1)
      }
    }
    for (const side of sides) {
      for (const [offset, w, y, material, kind] of [
        [1.46, 0.21, 0.062, iron, 0],
        [1.32, 0.031, 0.011, trim, 1],
        [1.26, 0.012, 0.008, crystal, 3],
      ]) {
        const [px, pz] = at(length * 0.5, side * offset)
        box(px, y, pz, w, 0.04, len, material, [0, yaw, 0], kind)
      }
      for (const along of [2.83, length - 2.83]) {
        const [px, pz] = at(along, 1.57 * side)
        beacon(px, pz)
      }
    }
  }

  // Compound columns, broken ribs and metal filigree. The central vault is
  // split above the causeway to frame the distant eclipse.
  function ruin(x, y, z, w, h, broken, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const local = (u, v, d = 0) => [x + c * u + s * d, y + v, z - s * u + c * d]
    for (const side of sides) {
      const [px, , pz] = local(w * side, 0)
      const r = w * 0.134
      // Each ruin has its own shattered rock foundation.
      pillar(px, y - 0.31, pz, r * 2.15, 0.84, iron, r * 1.98, 7)
      pillar(px, y - w * 0.62, pz, r * 0.41, w * 1.24, rock, r * 2.21, 6)
      pillar(px, y + h * 0.49, pz, r, h, rock, r * 0.83, 12)
      for (let i = 0; i < 6; i++) {
        const a = (i * pi) / 3
        pillar(
          px + r * 0.91 * Math.cos(a),
          y + h * 0.5,
          pz + r * 0.91 * Math.sin(a),
          r * 0.196,
          h,
          pale,
          r * 0.154,
          6,
        )
      }
      for (const [k, size, width, m] of [
        [0.055, 1.57, 0.14, iron],
        [0.148, 1.32, 0.036, trim],
        [0.21, 1.21, 0.06, rock],
        [0.85, 1.18, 0.05, iron],
        [0.914, 1.29, 0.033, trim],
        [0.97, 1.49, 0.082, rock],
      ]) {
        pillar(px, y + h * k, pz, r * size, h * width, m, r * size, 8, m === trim ? 1 : 0)
      }
      for (const [offset, v] of [
        [1.36, 0.62],
        [1.63, 0.37],
      ]) {
        const [ax, , az] = local(side * w * offset, 0)
        pillar(ax, y - w * 0.56, az, r * 0.08, w * 1.12, rock, r * 0.92, 6)
        pillar(ax, y + v * h * 0.5, az, 0.74 * r, h * v, rock, 0.67 * r, 8)
        pillar(ax, y + v * h, az, 0.88 * r, h * 0.052, trim, 0.87 * r, 8, 1)
        pillar(ax, y + v * h + 0.44 * w, az, 0.66 * r, w * 0.9, iron, 0.01, 8)
        rod([ax, y + h * v, az], local(side * w, h * 0.87), r * 0.8, r * 0.83, rock)
        rod([ax, y + h * v * 0.86, az], local(side * w, -h * 0.051), r * 1.13, r * 0.86, iron)
      }
      for (const k of [0.31, 0.68]) {
        const [fx, fy, fz] = local(w * side, h * k, r)
        box(fx, fy, fz, r * 0.42, r * 0.42, r * 0.21, trim, [0, angle, pi / 4], 1)
        const [sx, sy, sz] = local(w * side, h * k, 1.12 * r)
        box(sx, sy, sz, r * 0.258, r * 0.258, r * 0.12, crystal, [0, angle, pi / 4], 3)
      }
      let last, rail
      const end = broken ? Math.floor(4 + random() * (z < -15 ? 1 : 5)) : 12
      for (let i = 0; i <= end; i++) {
        const t = (i * pi) / 24
        const rise = h + w * 1.49 * Math.sin(t) * (1 - 0.31 * Math.cos(t))
        const next = local(w * side * Math.cos(t), rise)
        const edge = local(w * 0.925 * side * Math.cos(t), rise - w * 0.082, 0.118 * w)
        if (last) {
          rod(last, next, r * 1.82, r * 1.81, rock)
          rod(rail, edge, r * 0.28, r * 0.33, trim, 1)
        }
        last = next
        rail = edge
      }
      if (broken) {
        for (let i = 0; i < 7; i++) {
          const [a, b, d] = last,
            size = r * (0.26 + random() * 0.71)
          add(
            new T.DodecahedronGeometry(size),
            a + side * (random() - 0.72) * w * 0.33,
            b + w * random() * 0.54,
            d + random() * 0.56,
            rock,
            0,
            [i, 0.4, i * 0.58],
          )
        }
      }
    }
  }
  arches.forEach(([x, z, w, h, broken, angle], i) => {
    ruin(x, i ? -0.16 : -0.21, z, w, h, broken, angle)
    if (!i) ruin(0, -8, vista, 8.35, 12.25, true)
  })

  function rubble(x, y, z, r) {
    add(
      new T.DodecahedronGeometry(r),
      x,
      y,
      z,
      rock,
      0,
      [random(), random(), random()],
      0.34 + 0.42 * random(),
    )
  }
  function tower(x, y, z, r, h) {
    pillar(x, y + h * 0.42, z, r, h * 0.84, iron, r * 0.81, 8)
    pillar(x, y + h * 0.815, z, r * 1.06, 0.39, rock, r * 1.11, 8)
    pillar(x, y + h * 0.935, z, r * 0.82, h * 0.23, iron, 0, 8)
    for (let i = 0; i < 8; i++) {
      const a = pi * 0.25 * i
      const ax = x + r * 0.93 * Math.sin(a),
        az = z + r * 0.93 * Math.cos(a)
      pillar(ax, y + h * 0.45, az, r * 0.23, h * 0.91, rock, r * 0.14, 6)
      pillar(ax, y + h * 0.925, az, r * 0.22, h * 0.19, iron, 0, 5)
      const xx = x + r * 0.856 * Math.sin(a + 0.393),
        zz = z + r * 0.856 * Math.cos(a + 0.393)
      box(xx, y + h * 0.69, zz, 0.18 * r, 0.158 * h, 0.08, crystal, [0, a + 0.393, 0], 3, 0.68)
    }
  }
  for (let i = 0; i < 31; i++) {
    const a = (2 * pi * (i + 0.33)) / 31,
      d = 23 + grown + random() * 25
    const x = Math.sin(a) * d,
      z = middle - Math.cos(a) * d
    const h = 12 + random() * 17
    if (z < middle && Math.abs(x) < 0.41 * d) continue
    for (let k = 0; k < 8; k++) {
      const height = h * (0.35 + 0.76 * random())
      const xx = x + random() * 7 - 3.5,
        zz = z + random() * 6 - 3
      if (id === 2) crystalSpire(xx, -10, zz, height, 0.36)
      else
        pillar(
          xx,
          -12 + height * 0.48,
          zz,
          1.2 + random() * 1.9,
          height,
          rock,
          id === 1 ? 1.83 * random() : 0.08,
          6,
          0,
          [0.18 * random(), 0, 0.13 * random()],
        )
    }
    if (i % 3 === 0) tower(x, -6, z, 2.08, h * 0.92)
  }
  for (const side of sides) {
    for (let i = 0; i < 4; i++) {
      const x = side * (15 + grown * 0.6 + random() * 4),
        z = back - 16 + i * (9 + grown * 0.66)
      tower(x, -5, z, 1.21 + random(), 9 + random() * 11)
    }
    tower(side * 9.8, -7, vista - 1, 1.9, 17 + side * 2.1)
  }
  function outcrop(x, z) {
    if (id === 2) {
      crystalSpire(x, -1, z, 3.25 + random() * 2.2, 0.67)
    } else if (id === 1) {
      const h = 7.1 + 3.4 * random()
      pillar(x, -5.7 + h * 0.5, z, 0.64, h, iron, 0.55, 6)
      pillar(x, -5.67 + h, z, 0.53, 0.092, crystal, 0.52, 6, 3)
      pillar(x, -5.52 + h, z, 0.55, 0.21, rock, 0.51, 6)
    } else {
      rubble(x, -0.6, z, 0.6 + random() * 0.6)
      crystalSpire(x, 0.18, z, 1.38 + random() * 2, 0.53)
    }
  }
  function debris(x, z, side) {
    for (let i = 0; i < 7; i++) {
      const xx = x + side * 0.5 * random()
      rubble(xx, -0.15, z + 0.68 * random(), 0.23 + random() * 0.46)
      crystalSpire(xx, 0.03, z + 0.52 * random(), 0.47 + random() * 1.34, 0.84)
    }
    halo(x, 0.74, z, 2.27, 2.62, palette.glow, 0.36)
  }
  for (const side of sides) {
    for (const [x, z] of [
      [side * 3.09, 5.08],
      [side * 3.15, 8.35],
    ])
      if (level.clear(x, z, 0.2)) debris(x, z, side)
    if (forks) {
      for (let i = 0; i < 5; i++) outcrop(side * (5.42 + i * 0.47), -0.28 - i * 0.33)
      debris(side * 11.37, -5.68, side)
      debris(side * 7.52, -11.65, side)
    }
  }
  // Elsewhere, scenery gathers behind each island, where no bridge leaves.
  if (!forks)
    for (const { x: ix, z: iz, angle } of openSides(level)) {
      const c = Math.cos(angle),
        s = Math.sin(angle)
      debris(ix + 3.3 * c, iz + 3.3 * s, Math.sign(c) || 1)
      for (let i = 0; i < 5; i++) {
        const a = angle + (i - 2) * 0.16,
          r = 5 + i * 0.42
        const px = ix + r * Math.cos(a),
          pz = iz + r * Math.sin(a)
        if (level.clear(px, pz, 0.7)) outcrop(px, pz)
      }
    }
  for (let i = 0; i < 152; i++) {
    const a = i * 2.4,
      r = 17 + grown + random() * 14
    const h = random() * 18 - 8
    if (Math.cos(a) > 0.91 && h > 0) continue
    rubble(Math.sin(a) * r, h, middle - Math.cos(a) * r, 0.06 + random() ** 3 * 1.4)
  }
  finish()
  driftingMotes(scene, uniforms, random, back)
  const material = amber(uniforms)
  const nodes = level.shards.map(([x, z], i) => collectible(scene, x, z, i, flare, material, forks ? 6.6 : 11))
  const dust = sparks(scene, random, flare)
  const gates = forks ? causeways(scene) : null
  function collect(i) {
    dust.pop(nodes[i], uniforms.time.value)
  }

  function update(t, motion = true) {
    uniforms.time.value = t
    gates?.update(t)
    dust.update(t, motion)
    for (const node of nodes) node.update(t)
  }
  function dispose() {
    const geometries = new Set(),
      materials = new Set()
    scene.traverse((object) => {
      if (object.geometry && !object.isSprite) geometries.add(object.geometry)
      if (object.material) materials.add(object.material)
    })
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) material.dispose()
    for (const texture of [flare, seal, noise]) texture.dispose()
    scene.clear()
  }
  return { scene, update, gates, level, canWalk: gates?.walk || level.canWalk, nodes, collect, dispose }
}
