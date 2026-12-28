import * as T from 'three'
import { photophores } from './hadal.js'
import { botany } from './botany.js'
import { patinate } from './effigy-finish.js'
import { plumage } from './plumage.js'
import { lookupBody } from './bestiary.js'
import { littoral, pearlFinish } from './nacre.js'
import { colony } from './tidepool.js'
import { machineFor, inductor } from './machine-finish.js'
import { instrumentKit, dynamo, canineCasing, houndEngine, netFrame, relayJoint } from './dynamo.js'
import { visitors, visitorFinish, wayfarer } from './wayfarers.js'
import { company, cabaretFinish, castCurio } from './cabaret.js'
import { polish } from './polish.js'
import { articulation, avoidFrame, expression, comb } from './creature-fold.js'
import { attachmentList } from './sockets.js'
import { bindCluster } from './limb-batch.js'
import { bindStilt } from './stilt.js'
import { habitat } from './creature-habitat.js'
import { growCrest, bendCrest } from './creature-anatomy.js'
import { speciesMark, speciesForm } from './heraldry.js'
import { paintMark, cornea, ruff, stratify } from './creature-surface.js'
import { microSurface, paintDermis } from './dermis.js'
import { bindLeg, inhale, flexArm, shape } from './creature-motion.js'
import { detailRig, registerBatch, registerPanel } from './creature-detail.js'
import {
  contactMaterial,
  foldWing,
  paintSurface,
  watchAlbedo,
  watchRim,
  goldLane,
  ivoryLane,
  plateLane,
  silkLane,
} from './watch-surface.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { patternFor, fabric } from './pocket.js'
import { pocketCreature } from './mascot.js'
import { makeButterfly, butterflyColors } from './butterfly.js'
import { guildFinish } from './guild-surface.js'
import { orchid } from './orchid.js'
import { porcelain } from './porcelain.js'
import { dewWeb, spinnerMask } from './mist.js'
import { makeManta, mantaColors } from './manta.js'
import { dragonColors, makeDragon } from './dragon.js'
import { markMembrane, subsurface } from './subsurface.js'

export { detailCreatures } from './creature-detail.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const palettes = {
  ash: [0x6d6c78, 0x332e37, 0xff5926],
  obsidian: [0x484257, 0x201e29, 0xff301d],
  verdigris: [0x386364, 0x1c3038, 0x5effda],
  ember: [0x913f38, 0x391c28, 0xff4510],
  violet: [0x66527d, 0x291e3a, 0xf489ff],
  ivory: [0xbba68c, 0x564744, 0xff431b],
}

function randomSequence(seed) {
  let n = 1
  for (const c of String(seed)) n = Math.imul(31, n) + c.charCodeAt(0)
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// A panel specified in two parametric coordinates. Used for the wing membranes
// as well as fluted drapery, so the folds remain continuous in profile.
function panel(width, height, point) {
  const pos = [],
    uv = [],
    indices = []
  for (let j = 0; j <= height; j++) {
    for (let i = 0; i <= width; i++) {
      const u = i / width,
        v = j / height
      pos.push(...point(u, v))
      uv.push(u, v)
      const a = i + j * (width + 1),
        b = a + width + 1
      if (i < width && j < height) indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  registerPanel(geo, width, height)
  geo.computeVertexNormals()
  return geo
}

function falloff() {
  const bytes = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < bytes.length; i += 4) {
    const r = Math.hypot(((i / 4) % 64) - 31.5, (i >> 8) - 31.5) / 32
    bytes.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 2.4], i)
  }
  const map = new T.DataTexture(bytes, 64, 64)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

/** Independent, deterministic portrait/scene rig. Local +Z is the gaze axis. */
export function createCreature(rig, seed = 0, anatomy = {}, family) {
  const random = randomSequence(seed)
  const spectral = rig === 'floating',
    avian = rig === 'flying'
  const butterfly = avian && family === 'INS-105'
  const dragon = avian && family === 'REP-110'
  const manta = rig === 'serpentine' && family === 'AQU-105'
  const spinner = family === 'ARA-101' && rig === 'arachnid'
  const flower = family === 'VEG-102' && rig === 'amorphous'
  const machine = machineFor(family, rig)
  const colonyPlan = rig === 'amorphous' && Object.hasOwn(littoral, family) ? littoral[family] : null
  const specimen = lookupBody(family, rig)
  const toy = patternFor(family, rig)
  const curio = rig === 'articulated_object' && Object.hasOwn(company, family) ? company[family] : null
  const visitor = rig === 'biped' && Object.hasOwn(visitors, family) ? visitors[family] : null
  const puppet = family === 'ART-101' && rig === 'articulated_object'
  const impGuard = family === 'INF-3' && rig === 'biped'
  const hound = family === 'INF-4' && rig === 'quadruped'
  const shade = family === 'SPE-1' && spectral
  const guard = impGuard || hound || shade
  const mark = speciesMark(family)
  const form = speciesForm(family)
  const details = [],
    paws = [],
    legs = new Map(),
    stilts = new Map(),
    torsos = new Map(),
    flexures = new Map(),
    clusters = new Map(),
    faces = new Map(),
    arms = new Map(),
    wingsAt = new Set()
  const palette =
    (specimen
      ? [
          new T.Color(specimen.skin)
            .lerp(new T.Color(palettes[anatomy.palette]?.[0] ?? specimen.skin), 0.26)
            .getHex(),
          specimen.plate,
          specimen.light,
        ]
      : null) ??
    (colonyPlan
      ? [
          new T.Color(colonyPlan[1])
            .lerp(new T.Color(palettes[anatomy.palette]?.[0] ?? colonyPlan[1]), 0.257)
            .getHex(),
          colonyPlan[2],
          colonyPlan[3],
        ]
      : null) ??
    (machine
      ? [
          new T.Color(machine[1])
            .lerp(new T.Color(palettes[anatomy.palette]?.[0] ?? machine[1]), 0.22)
            .getHex(),
          machine[2],
          machine[3],
        ]
      : null) ??
    (visitor
      ? [
          new T.Color(visitor[1])
            .lerp(new T.Color(palettes[anatomy.palette]?.[0] ?? visitor[1]), 0.3)
            .getHex(),
          visitor[2],
          visitor[3],
        ]
      : null) ??
    (curio
      ? [
          new T.Color(curio[1]).lerp(new T.Color(palettes[anatomy.palette]?.[0] ?? curio[1]), 0.32).getHex(),
          curio[2],
          curio[3],
        ]
      : null) ??
    (toy
      ? [
          new T.Color(toy[2]).lerp(new T.Color(palettes[anatomy.palette]?.[0] ?? toy[2]), 0.24).getHex(),
          toy[3],
          toy[4],
        ]
      : null) ??
    (butterfly ? (butterflyColors[anatomy.palette] ?? butterflyColors.verdigris) : null) ??
    (manta ? (mantaColors[anatomy.palette] ?? mantaColors.verdigris) : null) ??
    (dragon ? (dragonColors[anatomy.palette] ?? dragonColors.ember) : null) ??
    palettes[anatomy.palette] ??
    (spinner ? [0x402b50, 0x211c31, 0x79ffff] : null) ??
    (flower ? [0x29716b, 0x0c2821, 0xffd77b] : null) ??
    (puppet ? [0x722648, 0x1e1a31, 0xff751c] : null) ??
    (spectral
      ? palettes.verdigris
      : [palettes.ember, palettes.ash, palettes.obsidian, palettes.violet][Math.floor(random() * 4)])
  const [hide, plate, flare] = palette
  const fire = spectral && !specimen ? 0x5affea : flare
  const bone = 0xdec89e,
    brass = 0xc98e4c,
    black = 0x100b13
  const metallic = !!machine || anatomy.surface === 'metal' || rig === 'articulated_object'
  const grain = new Uint8Array(128 * 128)
  for (let i = 0; i < grain.length; i++) grain[i] = random() * 255
  const bump = new T.DataTexture(grain, 128, 128, T.RedFormat)
  bump.wrapS = bump.wrapT = T.RepeatWrapping
  bump.magFilter = T.LinearFilter
  bump.minFilter = T.LinearMipMapLinearFilter
  bump.generateMipmaps = true
  bump.needsUpdate = true
  const scaled =
    (specimen && rig === 'quadruped' && !anatomy.surface) ||
    anatomy.surface === 'scaled' ||
    anatomy.surface === 'chitin'
  const translucent = spectral || anatomy.surface === 'crystal' || anatomy.surface === 'spectral'
  const rim = new T.Color(fire).lerp(new T.Color(0x82c9f8), 0.64).multiplyScalar(translucent ? 0.91 : 0.39)
  // The reliquary projects the original rig. A weaker rim remains on a
  // restored echo without altering its saved anatomy or palette.
  const resonance = { value: 0 },
    phaseLight = { value: 0 }
  const expressionState = { value: new T.Vector4() }
  const Material = guard || mark ? T.MeshPhysicalMaterial : T.MeshStandardMaterial
  const surface = new Material({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: metallic ? 0.32 : translucent ? 0.24 : scaled ? 0.41 : 0.57,
    metalness: metallic ? 0.55 : 0.13,
    bumpMap: bump,
    bumpScale: anatomy.surface === 'smooth' ? 0.0004 : 0.0017,
  })
  if (surface.isMeshPhysicalMaterial) {
    microSurface(surface)
    surface.clearcoat = toy ? 0.45 : 1
    surface.clearcoatRoughness = 0.213
    if (hound || shade || (toy && !metallic)) {
      surface.sheen = 1
      surface.sheenColor.setHex(shade ? 0x70dae3 : 0xfbb1a2)
      surface.sheenRoughness = 0.52
    }
  }
  // Preserve the silhouette against dark walls even away from the braziers.
  surface.userData.rock = metallic ? 'frame' : 'skin'
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.resonance = resonance
    shader.uniforms.phaseLight = phaseLight
    shader.uniforms.rimTint = { value: rim }
    shader.uniforms.scaledSkin = { value: scaled ? (dragon ? 2 : 1) : 0 }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 rimTint;\nuniform float scaledSkin; uniform float resonance, phaseLight;',
      )
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 st = vBumpMapUv;
      #if defined(WATCH) || defined(SPECIES_INK)
        float lane = floor((st.x+.35)*.5);
        st.x -= lane*2.;
      #else
        const float lane = 0.;
      #endif
      float fur=step(3.5,st.y);
      float webbing = step(1.5, st.y) - fur;
      st.y -= 2. * webbing + 4. * fur;
      float grain = texture2D(bumpMap,st).r * .34 + texture2D(bumpMap,st * .36).r * .43
        + texture2D(bumpMap,st * .11).r * .23;
      float veins = (1.0-smoothstep(.26,.39,grain)) * .23;
      ${guard ? watchAlbedo : 'diffuseColor.rgb *= (.36 + grain * .85 - veins);'}
      if (lane < 1.5 && fur < .5 && webbing < .5 && scaledSkin > .5 && (scaledSkin < 1.5 || st.x > 1.5)) {
        vec2 scales = st*vec2(24.,14.);
        scales.x += .5*mod(floor(scales.y),2.);
        vec2 uvScale = fract(scales)-.5;
        float lip = abs(uvScale.y-.37+1.6*uvScale.x*uvScale.x);
        diffuseColor.rgb *= .83+.51*smoothstep(.15,.55,uvScale.y)-.41*(1.-smoothstep(.015,.1,lip));
      }
      diffuseColor.rgb = saturate(diffuseColor.rgb);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      float edge = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
      #ifdef ABYSS_SURFACE
        // Diffuse wrap from the nearest lantern. Preserve the dark value
        // range of the scales while separating the jaw from the throat.
        float wrap=clamp(.31+.69*dot(normal,vec3(-.51,.71,.47)),0.,1.);
        vec3 hue=sqrt(max(diffuseColor.rgb,vec3(.0005)));
        vec3 warm=hue*vec3(.273,.183,.113)*wrap;
        outgoingLight+=rimTint*vec3(.47,.67,.59)*edge*.65+warm+diffuseColor.rgb*.146;
        outgoingLight+=vec3(.029,.054,.072)*pow(max(0.,dot(normal,vec3(.83,.39,.39))),2.);
      #else
        ${guard ? watchRim : 'outgoingLight += diffuseColor.rgb * 0.25 + rimTint * edge;'}
      #endif
      if(resonance>0.){
        float wave=sin(10.*vViewPosition.y+phaseLight*2.+4.*grain);
        float thread=smoothstep(.95,1.,wave);
        vec3 ice=vec3(.09,.86,.92);
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.12,.54,.67)+
          ice*(.055+.045*wave+thread*.15+1.37*edge+.41*veins),resonance);
      }
      #include <opaque_fragment>
    `,
      )
    if (guard || mark) {
      paintDermis(shader)
      paintSurface(shader)
      stratify(shader, expressionState)
    }
    if (mark) paintMark(shader, mark)
    if (specimen && avian) plumage(shader)
    if (specimen && rig === 'articulated_object') patinate(shader)
    if (specimen?.shape.botanical) botany(shader)
    if (specimen?.shape.hadal) photophores(shader, phaseLight)
    if (colonyPlan) pearlFinish(shader, new T.Color(fire))
    if (machine) inductor(shader, phaseLight, new T.Color(fire))
    if (visitor) visitorFinish(shader)
    if (curio) cabaretFinish(shader)
    if (toy) fabric(shader)
    if (spinner || flower || puppet) guildFinish(shader)
    polish(shader)
    subsurface(surface, shader, '.24 + .94 * (1.-st.y) + .75 * abs(2.*st.x-1.) + veins', 'webbing')
  }
  if (spinner || flower || puppet) surface.defines.GUILD_FINISH = 1
  if (colonyPlan) surface.defines.NACRE = 1
  if (machine) surface.defines.INDUCTOR = 1
  if (visitor) surface.defines.VISITOR = 1
  if (curio) surface.defines.CABARET = 1
  if (toy) surface.defines.WOVEN = 1
  if (guard) surface.defines.WATCH = 1
  if (mark) surface.defines.SPECIES_INK = 1
  if (specimen && avian) surface.defines.PLUMAGE = 1
  if (specimen && rig === 'articulated_object') surface.defines.EFFIGY = 1
  if (specimen?.shape.botanical) surface.defines.BOTANICAL = 1
  if (specimen?.shape.hadal) surface.defines.HADAL = 1
  if (specimen && (rig === 'quadruped' || (rig === 'serpentine' && specimen.shape.scales)) && !metallic)
    surface.defines.REPTILE = 1
  const lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide })
  // Emissive tiles separate the corneas of the central and side heads.
  // Three blink clocks still share the same material and draw per joint.
  const eyelids = { value: new T.Vector3() }
  const irisState = { value: new T.Vector4() }
  const eyeLamp = { value: new T.Vector3(-0.32, 0.52, 1).normalize() }
  const eyeTint = { value: new T.Color(0xffeccd) }
  lit.onBeforeCompile = (shader) => {
    shader.uniforms.eyelids = eyelids
    shader.uniforms.irisState = irisState
    shader.uniforms.eyeLamp = eyeLamp
    shader.uniforms.eyeTint = eyeTint
    shader.uniforms.expression = expressionState
    cornea(shader)
  }
  lit.userData.rock = 'cornea'
  const gradient = falloff()
  const aura = new T.SpriteMaterial({
    map: gradient,
    color: fire,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  })
  aura.userData.rock = 'halo'
  const group = new T.Group()
  group.name = 'Creature:' + rig
  if (mark) {
    group.userData.mark = mark
    group.userData.form = form
  }
  const moves = []
  // Independent channels let a current gesture finish naturally when the
  // simulation switches behaviour (e.g. feeding straight after a patrol).
  const pose = {
    bored: 0,
    sleeping: 0,
    resting: 0,
    agitated: 0,
    hiding: 0,
    patrolling: 0,
    exploring: 0,
    hungry: 0,
    feeding: 0,
    playing: 0,
    friendly: 0,
  }
  const channels = Object.keys(pose)
  const gazeTarget = new T.Vector3()
  // Screen coordinates are relative to the centre of the animal, +Y up.
  // The target belongs to this actor only. The visitor never moves its root.
  let aimX = 0,
    aimY = 0,
    weight = 0,
    reaction = 'watch'
  let attentionWeight = 0,
    welcome = 0,
    recoil = 0,
    responseTime = 0
  let nod = 0,
    shake = 0
  function attention(x = 0, y = 0, mood = 'watch', strength = 1) {
    aimX = T.MathUtils.clamp(x, -1, 1)
    aimY = T.MathUtils.clamp(y, -1, 1)
    weight = T.MathUtils.clamp(strength, 0, 1)
    if (reaction !== mood || weight === 0) responseTime = 0
    reaction = mood
  }
  group.userData.attention = attention
  let eyeYaw = 0,
    eyePitch = 0,
    stride = 0,
    pace = 0,
    fatigue = 0,
    chew = 0,
    focus = 0
  let observer, feedingAnchor, journey, attachments
  const heads =
    family == null ||
    hound ||
    family === 'CYB-3' ||
    family === 'CHI-1' ||
    anatomy.head === 'triple' ||
    family === 'REP-109' ||
    family === 'DLC08-A2'
      ? 3
      : 1

  function joint(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  let ornament = false
  const body = joint(group)
  const batches = new Map()
  function bake(parent, geo, color, glow = false, lane = 0) {
    // A fixed die is a modelling transform, not another renderable joint.
    if (parent.userData.mould) {
      parent.updateMatrix()
      geo.applyMatrix4(parent.matrix)
      parent = parent.userData.mould
    }
    if ((guard || mark) && !glow) {
      // A mechanical orb has a shell in place of hide. Reserve lane 5 for
      // unpainted accents such as the dark eye socket and inside of a jaw.
      const shell = rig === 'articulated_object' && color === plate
      let tile = lane || (puppet && color === 0xffecd4 ? 14 : spinner && color === plate ? 18 : 0)
      if (!tile && color !== hide && !shell) {
        if (color === brass) tile = goldLane
        else if (color === bone) tile = ivoryLane
        else if (color === plate) tile = plateLane
        else if (mark) tile = 10
      }
      const uv = geo.attributes.uv
      if (tile) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + tile)
    }
    const rgb = new T.Color(color)
    const p = geo.attributes.position,
      values = []
    for (let i = 0; i < p.count; i++) {
      const variation = glow
        ? 1
        : toy
          ? 0.969 + random() * 0.062
          : guard
            ? 0.94 + random() * 0.12
            : 0.86 + random() * 0.28
      values.push(rgb.r * variation, rgb.g * variation, rgb.b * variation)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(values, 3))
    if (!batches.has(parent)) batches.set(parent, [[], []])
    batches.get(parent)[Number(glow)].push(geo)
  }
  function orb(parent, color, x, y, z, w, h = w, d = w, tilt = 0, glow = false) {
    const carved = specimen && rig !== 'quadruped' && Math.max(w, h, d) > 0.068
    const geo = ornament && !carved ? new T.SphereGeometry(1, 9, 7) : new T.SphereGeometry(1, 14, 10)
    geo.scale(w, h, d).rotateZ(tilt).translate(x, y, z)
    bake(parent, geo, color, glow)
  }
  function glint(parent, x, y, z, size) {
    const sprite = new T.Sprite(aura)
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    parent.add(sprite)
  }
  function ring(parent, color, x, y, z, radius, thickness, tilt = 0, glow = false) {
    const geo = new T.TorusGeometry(radius, thickness, 6, 48)
    geo.rotateX(tilt).translate(x, y, z)
    bake(parent, geo, color, glow)
  }
  // Eight facets per stone, sharing the joint's material and draw call.
  function jewel(g, color, x, y, z, w, h, tilt = 0, glow = false) {
    const stone = new T.OctahedronGeometry()
    stone.setIndex(Array.from({ length: stone.attributes.position.count }, (_, i) => i))
    stone
      .scale(w, h, w * 0.72)
      .rotateZ(tilt)
      .translate(x, y, z)
    if (glow) {
      // Negative UVs distinguish cut gems from soft lights in this batch.
      const uv = stone.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) - 3)
    }
    bake(g, stone, color, glow)
  }
  function brooch(g, x, y, z, size) {
    jewel(g, brass, x, y, z, size, size * 1.53)
    jewel(g, plate, x, y, z + size * 0.22, size * 0.81, size * 1.26)
    jewel(g, fire, x, y, z + size * 0.65, size * 0.5, size * 0.93, 0, true)
    for (const s of sides) {
      jewel(g, bone, x + s * size, y, z, size * 0.21, size * 0.21)
      jewel(g, brass, x, y + s * size * 1.8, z, size * 0.18, size * 0.38)
    }
  }
  // Sweep a tapered profile along an anatomical centerline. Rings at the
  // bases of the horns taper off towards the tips.
  function sweep(parent, color, points, radii, ridged = false, glow = false, finish) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const carved = specimen && rig !== 'quadruped' && radii[0] > 0.057
    const steps = ridged ? 42 : points.length * (carved ? 4 : ornament ? 2 : points.length <= 3 ? 3 : 6)
    const sides = carved || ridged || (!ornament && radii[0] > 0.1) ? 12 : 7
    const geo = new T.TubeGeometry(path, steps, 1, sides, false)
    const pos = geo.attributes.position,
      normal = geo.attributes.normal
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        f = t * (radii.length - 1),
        k = Math.min(Math.floor(f), radii.length - 2)
      const r = T.MathUtils.lerp(radii[k], radii[k + 1], f - k)
      const radius = r * (ridged ? 1 + 0.11 * sin(24 * PI * t) : 1)
      const p = path.getPointAt(t)
      for (let j = 0; j <= sides; j++) {
        const a = i * (sides + 1) + j
        pos.setXYZ(
          a,
          p.x + radius * normal.getX(a),
          p.y + radius * normal.getY(a),
          p.z + radius * normal.getZ(a),
        )
      }
    }
    geo.computeVertexNormals()
    bake(parent, geo, color, glow)
    finish?.(geo)
    return path
  }
  const spine = (g, c, base, mid, end, size) => sweep(g, c, [base, mid, end], [size, size * 0.5, 0])
  // Broad at the base with a raised keel and a pointed, swept tip.
  // Local coordinates let the scale follow the joint in a single batch.
  function scaleBlade(g, color, start, end, width, depth) {
    const plate = panel(4, 4, (u, v) => {
      const ridge = 1 - Math.abs(2 * u - 1)
      const taper = shade ? sin(PI * v ** 0.76) : (1 - v) * (0.78 + 0.46 * sin(PI * v))
      return [
        T.MathUtils.lerp(start[0], end[0], v) + (2 * u - 1) * width * taper,
        T.MathUtils.lerp(start[1], end[1], v),
        T.MathUtils.lerp(start[2], end[2], v) + depth * ridge * sin(PI * v),
      ]
    })
    bake(g, plate, color)
  }
  const pupils = []
  function eye(g, x, y, z, size, tilt) {
    pupils.push({ g, point: new T.Vector3(x, y, z), size })
    const align = (geo) =>
      geo
        .scale(size, size, size)
        .rotateZ(tilt)
        .rotateY(tilt * 0.48)
        .translate(x, y, z)
    bake(g, align(new T.SphereGeometry(1, 14, 10).scale(1.27, 0.71, 0.49)), black)
    const glass = panel(14, 8, (u, v) => {
      const a = 2 * u - 1
      const b = (2 * v - 1) * (1 - a * a) * 0.49
      const depth = 0.49 * Math.sqrt(1 - (a / 1.27) ** 2 - (b / 0.71) ** 2)
      return [a, b, depth + 0.036]
    })
    const uv = glass.attributes.uv
    const tile = hound && g.position.x ? (g.position.x < 0 ? 4 : 6) : 2
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + tile)
    bake(g, align(glass), fire, true)
    glint(g, x, y, z + size * 0.52, size * 3.8)
  }
  function face(g, canine = false, eyes = anatomy.eyes ?? 2) {
    faces.set(g, canine)
    const count = eyes
    const masked = anatomy.head === 'masked' || anatomy.head === 'mask'
    orb(g, plate, 0, 0, 0, 0.165, 0.183, 0.175)
    orb(g, black, 0, -0.076, 0.109, 0.114, 0.105, 0.083)
    const horn = 0.95 + random() * 0.19
    for (const s of sides) {
      // Broad brow and cheek plate, with an inset between them for the eye.
      orb(g, hide, s * 0.071, 0.039, 0.137, 0.111, 0.049, 0.066, s * 0.4)
      if (masked) {
        for (let i = 0; i < 3; i++) {
          jewel(
            g,
            brass,
            s * (0.058 + 0.026 * i),
            0.088 + 0.011 * i,
            0.177 - 0.005 * i,
            0.012,
            0.044 - i * 0.004,
            -s * (0.25 + 0.11 * i),
          )
        }
        sweep(
          g,
          brass,
          [
            [s * 0.02, 0.042, 0.193],
            [s * 0.105, 0.086, 0.181],
            [s * 0.191, 0.106, 0.133],
            [s * 0.216, 0.129, 0.11],
          ],
          [0.009, 0.014, 0.009, 0],
        )
        sweep(
          g,
          brass,
          [
            [s * 0.044, -0.074, 0.167],
            [s * 0.119, -0.039, 0.176],
            [s * 0.15, -0.013, 0.16],
          ],
          [0.004, 0.01, 0],
        )
      }
      sweep(
        g,
        hide,
        [
          [s * 0.15, 0, 0.067],
          [s * 0.121, -0.057, 0.128],
          [s * 0.07, -0.126, 0.165],
          [s * 0.054, -0.193, 0.155],
        ],
        [0.044, 0.039, 0.028, 0],
      )
      spine(g, plate, [s * 0.117, 0.04, 0], [s * 0.238, 0.106, -0.031], [s * 0.285, 0.195, -0.143], 0.058)
      if (canine) {
        spine(g, hide, [s * 0.1, 0.092, 0.008], [s * 0.16, 0.192, -0.027], [s * 0.175, 0.29, -0.06], 0.069)
        spine(
          g,
          plate,
          [s * 0.128, 0.135, 0.028],
          [s * 0.158, 0.188, 0.009],
          [s * 0.171, 0.259, -0.038],
          0.031,
        )
        for (let i = 0; i < 3; i++) {
          jewel(
            g,
            i === 1 ? fire : brass,
            s * (0.11 - i * 0.022),
            -0.049 - i * 0.013,
            0.176,
            0.01,
            0.028,
            -s * 0.46,
            i === 1,
          )
        }
        sweep(
          g,
          brass,
          [
            [s * 0.016, 0.022, 0.19],
            [s * 0.088, 0.06, 0.201],
            [s * 0.17, 0.108, 0.159],
          ],
          [0.004, 0.01, 0],
        )
        for (let i = 0; i < 6; i++) {
          const y = 0.095 - i * 0.053
          spine(
            g,
            i % 2 ? hide : plate,
            [s * 0.11, y, 0],
            [s * 0.185, y - 0.04, -0.045],
            [s * (0.22 + random() * 0.071), y - 0.113, -0.085],
            0.059,
          )
        }
      } else if (anatomy.head !== 'smooth') {
        const curl = sweep(
          g,
          plate,
          [
            [s * 0.093, 0.112, -0.01],
            [s * 0.22, 0.204, -0.061],
            [s * 0.235, 0.373 * horn, -0.097],
            [s * 0.161, 0.47 * horn, -0.024],
            [s * 0.165, 0.545 * horn, 0.062],
          ],
          [0.069, 0.056, 0.037, 0.021, 0],
          true,
        )
        spine(g, hide, [s * 0.06, 0.105, 0.069], [s * 0.117, 0.22, 0.053], [s * 0.098, 0.34, -0.029], 0.04)
        ring(g, brass, s * 0.217, 0.21, -0.061, 0.057, 0.009, PI / 2)
        for (let i = 0; i < 4; i++) {
          const p = curl.getPointAt(0.335 + i * 0.076)
          jewel(
            g,
            i === 3 ? bone : brass,
            p.x,
            p.y,
            p.z + 0.048 - 0.006 * i,
            0.014 - i * 0.001,
            0.023,
            s * (0.1 + i * 0.04),
          )
        }
      }
      const pairs = Math.floor(count / 2)
      if (!pairs) {
        // A two-eyed tricephalic mutation retains its lateral jaws. The
        // shields cover their sockets without adding four active corneas.
        orb(g, plate, s * 0.078, 0.004, 0.178, 0.072, 0.036, 0.027, s * 0.32)
        jewel(g, brass, s * 0.078, 0.004, 0.204, 0.039, 0.037, s * 0.32)
      }
      for (let i = 0; i < pairs; i++)
        eye(g, s * (0.078 + i * 0.019), 0.004 + i * 0.047, 0.178 - i * 0.006, i ? 0.027 : 0.054, s * 0.32)
      for (let i = 0; i < 4; i++) {
        const x = s * (0.017 + i * 0.021),
          z = canine ? 0.342 - i * 0.033 : 0.192 - i * 0.007
        spine(
          g,
          bone,
          [x, -0.096, z],
          [x, canine ? -0.132 : -0.119, z + 0.007],
          [x * 0.86, (canine ? -0.149 : -0.139) - (i === 2 ? 0.043 : 0), z],
          0.012,
        )
      }
    }
    if (canine) {
      orb(g, hide, 0, -0.068, 0.21, 0.098, 0.059, 0.151)
      for (const s of sides) {
        orb(g, hide, s * 0.038, -0.088, 0.288, 0.057, 0.04, 0.07, s * 0.1)
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257
          const x = 0.014 + 0.014 * cos(a)
          const y = -0.01 + 0.011 * sin(a)
          const z = 0.288 + 0.07 * Math.sqrt(1 - (x / 0.057) ** 2 - (y / 0.04) ** 2)
          jewel(g, plate, s * (0.038 + x), -0.088 + y, z, 0.004, 0.004)
        }
        orb(g, 0x020108, s * 0.029, -0.07, 0.366, 0.016, 0.009, 0.007, -s * 0.42)
      }
      if (anatomy.head === 'reptilian') {
        for (let i = 0; i < 3; i++) {
          const y = 0.065 + i * 0.042
          spine(
            g,
            plate,
            [0, y, 0.137 - i * 0.037],
            [0, y + 0.045, 0.129 - i * 0.037],
            [0, y + 0.073, 0.081 - i * 0.037],
            0.031,
          )
        }
      }
      orb(g, black, 0, -0.065, 0.34, 0.058, 0.029, 0.034)
      if (hound)
        details.push(() => {
          bake(g, ruff(false), hide)
          for (const s of sides) {
            // A pair of swept cheek ruffs behind each jaw and an inner ear.
            for (let j = 0; j < 4; j++) {
              const y = 0.054 - j * 0.051
              scaleBlade(
                g,
                j % 2 ? hide : plate,
                [s * 0.135, y, 0.104],
                [s * (0.244 - j * 0.013), y - 0.138, 0.019],
                0.059,
                0.028,
              )
            }
            scaleBlade(g, 0x793354, [s * 0.114, 0.116, 0.078], [s * 0.17, 0.26, -0.013], 0.044, 0.013)
            spine(
              g,
              bone,
              [s * 0.077, -0.093, 0.261],
              [s * 0.088, -0.138, 0.274],
              [s * 0.071, -0.18, 0.283],
              0.016,
            )
          }
        })
      const jaw = joint(g, 0, -0.106, 0.094)
      orb(jaw, plate, 0, -0.046, 0.095, 0.086, 0.041, 0.14)
      orb(jaw, 0x491328, 0, -0.02, 0.141, 0.072, 0.022, 0.08)
      for (const s of sides) {
        spine(
          jaw,
          bone,
          [s * 0.059, -0.035, 0.188],
          [s * 0.06, -0.015, 0.196],
          [s * 0.057, 0.019, 0.19],
          0.012,
        )
      }
      moves.push((t, b) => {
        jaw.rotation.x =
          0.024 * (1 + b) +
          0.32 * chew +
          0.115 * pose.agitated * (1 + sin(t * 12)) +
          0.121 * welcome +
          0.24 * recoil +
          0.095 * pose.playing * (1 + sin(t * 7.7))
      })
    } else {
      if (avian) {
        spine(g, brass, [0, 0.026, 0.172], [0, -0.047, 0.286], [0, -0.168, 0.257], 0.086)
      } else {
        spine(g, masked ? brass : hide, [0, 0.101, 0.132], [0, 0, 0.175], [0, -0.089, 0.211], 0.048)
      }
      spine(g, hide, [0, -0.132, 0.136], [0, -0.189, 0.127], [0, -0.237, 0.164], 0.055)
      brooch(g, 0, 0.123, 0.174, 0.037)
    }
  }
  function gaze(g, bias = 0) {
    g.name = bias ? 'Head:' + Math.sign(bias) : 'Head'
    if (!bias) feedingAnchor = joint(g, 0, -0.116, rig === 'quadruped' ? 0.35 : 0.216)
    const phase = random() * 6
    moves.push((t, breath, mood) => {
      const scan =
        0.21 * sin(t * 1.04 + phase) +
        0.061 * sin(t * 2.7 + phase) +
        pose.patrolling * 0.21 * cos(t) +
        pose.bored * 0.39 * sin(t * 0.71)
      const alert = 1 - (fatigue + 0.56 * pose.feeding) * (1 - attentionWeight)
      const searching = 0.18 * pose.hungry * sin(3.21 * t + phase)
      const wandering = (scan * (1 - focus * 0.8) + searching) * (1 - attentionWeight)
      // The three heads converge, keeping a little clearance for the manes.
      g.rotation.y =
        bias * (1 - attentionWeight * 0.84) +
        alert * (eyeYaw + wandering) +
        shake * (1 - Math.abs(bias) * 0.4)
      g.rotation.x =
        0.065 +
        nod -
        0.15 * recoil +
        alert * eyePitch +
        breath * 0.053 -
        mood * 0.115 +
        fatigue * 0.29 * (1 - attentionWeight) +
        0.16 * pose.hungry +
        0.15 * pose.feeding +
        0.18 * chew +
        0.095 * pose.playing * sin(t * 7 + bias) +
        Math.abs(bias) * 0.12 * sin(t * 2.31 + phase) * alert
      g.rotation.z =
        0.065 * sin(1.32 * t + phase) -
        0.155 * eyeYaw * attentionWeight +
        welcome * (0.13 - bias * 0.17) +
        0.16 * pose.sleeping +
        pose.friendly * (0.135 + 0.085 * cos(2 * t + 3 * bias)) +
        0.065 * pose.agitated * sin(t * 10)
    })
  }
  function wings(chest, offset, scale) {
    for (const s of sides) {
      const g = joint(chest, s * 0.15, offset, -0.16)
      g.scale.set(s * scale * (form?.radius ?? 1), scale, scale)
      g.name = 'Wing:' + s
      wingsAt.add(g)
      const knuckle = [0.89, 0.66, -0.13]
      const tips = [
        [0.01, -0.36, 0],
        [0.44, -0.84, -0.19],
        [0.94, -0.97, -0.36],
        [1.35, -0.67, -0.38],
        [1.64, -0.25, -0.28],
      ]
      const arc = (p, t) => [
        T.MathUtils.lerp(knuckle[0], p[0], t) + 0.13 * sin(PI * t),
        T.MathUtils.lerp(knuckle[1], p[1], t) + 0.16 * sin(PI * t),
        T.MathUtils.lerp(knuckle[2], p[2], t) - 0.17 * sin(PI * t),
      ]
      for (let i = 1; i < tips.length; i++) {
        const before = tips[i - 1],
          after = tips[i]
        const sheet = panel(18, 12, (u, v) => {
          const bow = sin(u * PI),
            a = arc(before, v),
            b = arc(after, v)
          return [
            a[0] + u * (b[0] - a[0]),
            a[1] + u * (b[1] - a[1]) + 0.25 * bow * v ** 3,
            a[2] + u * (b[2] - a[2]) - bow * 0.098 * v + 0.015 * sin(u * PI * 6) * v,
          ]
        })
        markMembrane(sheet)
        bake(g, sheet, avian ? hide : 0x702236)
        if (avian) {
          for (let j = 0; j < 6; j++) {
            const u = j / 6
            const stop = before.map((v, k) => v + u * (after[k] - v))
            const a = arc(stop, 0.571),
              b = arc(stop, 0.884),
              c = arc(stop, 1)
            spine(g, j % 2 ? plate : hide, a, b, [c[0] + 0.071, c[1] - 0.153, c[2]], 0.064)
            spine(g, brass, [a[0], a[1], a[2] + 0.057], [b[0], b[1], b[2] + 0.022], c, 0.008)
          }
        }
        const points = [0, 0.25, 0.5, 0.75, 1].map((t) => arc(after, t))
        sweep(g, plate, points, [0.055, 0.04, 0.031, 0.019, 0.004])
        const tip = points[4]
        spine(
          g,
          bone,
          tip,
          [tip[0], tip[1] - 0.053, tip[2]],
          [tip[0] - 0.031, tip[1] - 0.116, tip[2] + 0.03],
          0.017,
        )
        for (let j = 1; j <= 3; j++) {
          const v = 0.17 + j * 0.16,
            a = arc(after, v),
            b = arc(before, v + 0.26)
          spine(g, hide, a, [a[0] - 0.05, a[1] - 0.089, a[2] - 0.047], [(a[0] + b[0]) / 2, b[1], b[2]], 0.012)
        }
      }
      sweep(
        g,
        plate,
        [[0, 0, 0], [0.44, 0.095, -0.07], knuckle, [1.25, 0.67, -0.167], [1.52, 0.602, -0.185]],
        [0.103, 0.081, 0.066, 0.028, 0],
      )
      spine(g, bone, knuckle, [0.91, 0.774, -0.11], [0.87, 0.873, -0.043], 0.049)
      for (let i = 0; i < 4; i++) {
        const x = 0.48 + i * 0.093,
          y = 0.132 + i * 0.122
        spine(g, hide, [x, y, -0.09], [x - 0.025, y + 0.136, -0.12], [x - 0.086, y + 0.2, -0.132], 0.041)
      }
      if (impGuard)
        details.push(() => {
          // Articulated thumb, metacarpal shield and the leading tendon's fillet.
          orb(g, plate, 0.88, 0.649, -0.126, 0.115, 0.084, 0.093, -0.54)
          sweep(
            g,
            brass,
            [
              [0.28, 0.071, 0.016],
              [0.46, 0.136, 0.021],
              [0.717, 0.48, -0.042],
              [0.89, 0.681, -0.048],
              [1.33, 0.68, -0.146],
            ],
            [0.004, 0.012, 0.008, 0.012, 0],
          )
          for (let i = 0; i < 3; i++) {
            const x = 0.86 + 0.047 * i
            jewel(g, i === 1 ? bone : brass, x, 0.66 - (i % 2) * 0.037, -0.037, 0.018, 0.041, -0.34)
          }
        })
      moves.push((t, b) => {
        const lift =
          0.18 * pose.playing * sin(t * 6) +
          0.14 * pose.agitated * (0.7 + 0.3 * sin(t * 8)) +
          0.12 * welcome -
          0.16 * recoil
        g.rotation.y = s * (0.54 + b * (avian ? 0.4 : 0.111) * (1 - fatigue) + 0.48 * fatigue - lift)
        g.rotation.z = s * ((avian ? 0.27 * sin(t * 3) : 0.064 * b) * (1 - fatigue) - fatigue * 0.15 + lift)
      })
    }
  }
  function arm(chest, s, y, scale = 1) {
    const g = joint(chest, s * 0.29, y, 0)
    g.name = 'Arm:' + s + ':' + y
    g.scale.set(s * scale, scale, scale)
    orb(g, hide, 0.043, -0.025, 0, 0.155, 0.16, 0.147)
    // Scalloped shoulder guard bound to the humerus, clear of the elbow.
    for (let n = 0; n < 2; n++) {
      const x = 0.061 + n * 0.033
      const y = 0.049 - n * 0.118
      orb(g, plate, x, y, 0, 0.176, 0.108, 0.166, -0.38)
      sweep(
        g,
        brass,
        [
          [x - 0.126, y - 0.016, 0.106],
          [x, y - 0.044, 0.164],
          [x + 0.124, y - 0.093, 0.092],
          [x + 0.174, y - 0.065, 0],
        ],
        [0.005, 0.012, 0.01, 0.003],
      )
      jewel(g, n ? brass : bone, x + 0.033, y - 0.009, 0.168, 0.021, 0.032, 0.34)
    }
    sweep(
      g,
      hide,
      [
        [0, 0, 0],
        [0.118, -0.134, 0.026],
        [0.212, -0.343, -0.05],
      ],
      [0.122, 0.116, 0.069],
    )
    orb(g, plate, 0.213, -0.343, -0.05, 0.081, 0.099, 0.098)
    const elbow = joint(g, 0.213, -0.343, -0.05)
    arms.set(g, elbow)
    // Keep the forearm geometry in shoulder space, then pivot it at the ulna.
    const forearm = joint(elbow, -0.213, 0.343, 0.05)
    sweep(
      forearm,
      hide,
      [
        [0.212, -0.343, -0.05],
        [0.279, -0.503, 0.127],
        [0.321, -0.682, 0.173],
      ],
      [0.069, 0.105, 0.044],
    )
    sweep(
      forearm,
      plate,
      [
        [0.214, -0.348, -0.067],
        [0.314, -0.477, 0.106],
        [0.329, -0.646, 0.174],
      ],
      [0.083, 0.087, 0.039],
    )
    ring(forearm, brass, 0.319, -0.644, 0.164, 0.063, 0.013, 1.05)
    if (!visitor)
      for (let i = 0; i < 3; i++) {
        const x = 0.02 + i * 0.057
        spine(
          g,
          plate,
          [x, 0.04, 0],
          [x * 1.35, 0.182 - i * 0.039, -0.042],
          [x * 2.35, 0.28 - i * 0.069, -0.066],
          0.061,
        )
        spine(
          forearm,
          plate,
          [0.282, -0.41 - i * 0.066, 0.048 + i * 0.05],
          [0.398, -0.367 - i * 0.086, 0.028 + i * 0.044],
          [0.48, -0.29 - i * 0.1, 0.02 + i * 0.049],
          0.038,
        )
      }
    orb(forearm, hide, 0.318, -0.733, 0.194, 0.069, 0.093, 0.079)
    for (let i = 0; i < 4; i++) {
      const x = 0.271 + i * 0.029,
        z = 0.174 + i * 0.023,
        y = -0.873 + Math.abs(1 - i) * 0.012
      sweep(
        forearm,
        hide,
        [
          [x, -0.747, z],
          [x + 0.009, -0.797, z + 0.021],
          [x - 0.03, y, z + 0.064],
        ],
        [0.023, 0.019, 0.013],
      )
      spine(
        forearm,
        bone,
        [x - 0.03, y, z + 0.063],
        [x - 0.066, y - 0.031, z + 0.072],
        [x - 0.093, y - 0.032, z + 0.055],
        0.014,
      )
    }
    spine(forearm, plate, [0.27, -0.711, 0.215], [0.203, -0.775, 0.24], [0.195, -0.827, 0.281], 0.032)
    moves.push((t, b, m) => {
      const wave = s > 0 ? pose.friendly * (0.73 + 0.27 * sin(t * 4.6)) : 0
      const reach =
        pose.feeding + 0.53 * pose.hungry + wave + (0.38 + 0.29 * s * aimX) * welcome - 0.14 * recoil
      g.rotation.z =
        s * (0.045 * b + 0.1 * m + (spectral ? 0.21 : 0) + 0.14 * pose.playing - 0.18 * pose.feeding)
      g.rotation.x =
        0.095 * sin(t * 1.57 + s) -
        0.24 * m -
        (spectral ? 0.37 : 0) -
        0.28 * reach -
        0.21 * s * pace * cos(stride)
      elbow.rotation.x = -0.87 * reach - 0.33 * pose.playing * (1 + s * sin(5 * t)) - 0.18 * pose.agitated
      elbow.rotation.y = -0.64 * pose.feeding - 0.18 * chew - 0.57 * welcome
    })
    return { g, forearm }
  }
  function foot(parent, x, z, back) {
    const hip = joint(parent, x, 0.96, z)
    hip.name = 'Leg:' + x + ':' + z
    const g = joint(hip, -x, -0.96, -z)
    const diagonal = Math.sign(x) * (back ? -1 : 1)
    if (avian)
      moves.push(() => {
        const lifted = Math.max(0, diagonal * sin(stride))
        hip.position.y = 0.96 + 0.062 * lifted * pace
        hip.rotation.z = 0.092 * diagonal * cos(stride) * pace
        hip.position.z = z + 0.047 * diagonal * cos(stride) * pace
      })
    const s = Math.sign(x),
      toe = z + (back ? 0.062 : 0.16)
    const knee = [x * 1.15, 0.632, z + (back ? 0.114 : 0.206)]
    const ankle = [x * 1.28, 0.294, z - (back ? 0.229 : 0.077)]
    if (!avian) {
      const contact = new T.Vector3()
      paws.push(contact)
      legs.set(g, { x, z, back, toe, knee, ankle, contact })
    }
    orb(g, hide, x, 0.942, z, 0.138, 0.152, 0.147)
    sweep(
      g,
      hide,
      [[x, 0.995, z], knee, ankle, [x * 1.32, 0.109, toe - 0.021]],
      [0.128, 0.154, 0.106, 0.088, 0.071, 0.071],
    )
    if (visitor) return { g, x, knee, ankle, toe }
    for (let i = 0; i < 3; i++) {
      const px = x * 1.1 + s * 0.029 * i,
        py = 1.047 - 0.072 * i
      spine(
        g,
        plate,
        [px, py, 0.012 + z],
        [px + s * 0.086, py - 0.05, 0.057 + z],
        [px + s * 0.123, py - 0.182, z + 0.136],
        0.075,
      )
    }
    orb(g, plate, knee[0], knee[1], knee[2] + 0.072, 0.111, 0.139, 0.108)
    spine(
      g,
      plate,
      knee,
      [knee[0] + s * 0.035, 0.721, knee[2] + 0.07],
      [knee[0] + s * 0.052, 0.824, knee[2] + 0.222],
      0.073,
    )
    spine(g, plate, ankle, [x * 1.28, 0.362, ankle[2] - 0.082], [x * 1.27, 0.438, ankle[2] - 0.128], 0.053)
    if (guard)
      details.push(() => {
        const kx = knee[0],
          kz = knee[2],
          ax = ankle[0],
          az = ankle[2]
        // Calf and extensor curve around the hock.
        sweep(
          g,
          hide,
          [
            [kx, 0.64, kz],
            [ax + s * 0.036, 0.49, (kz + az) * 0.5 - 0.023],
            [ax, 0.32, az],
          ],
          [0.068, 0.098, 0.054],
        )
        sweep(
          g,
          plate,
          [
            [kx, 0.583, kz + 0.138],
            [ax, 0.453, (kz + az) * 0.5 + 0.081],
            [ax, 0.278, az + 0.059],
            [x * 1.32, 0.132, toe + 0.04],
          ],
          [0.036, 0.056, 0.031, 0.023],
        )
        for (let j = 0; j < 3; j++) {
          scaleBlade(
            g,
            j === 1 ? hide : plate,
            [kx, 0.723 - j * 0.066, kz + 0.168],
            [kx + s * 0.019, 0.59 - j * 0.066, kz + 0.189 - j * 0.041],
            0.094 - j * 0.014,
            0.032,
          )
        }
        jewel(g, brass, kx, 0.677, kz + 0.202, 0.016, 0.045)
        // Broad metatarsal pad and knuckles support the claws at ground level.
        orb(g, plate, x * 1.32, 0.059, toe + 0.063, 0.129, 0.054, 0.157)
        for (let i = -1; i <= 1; i++) {
          const px = x * 1.32 + i * 0.071
          orb(g, hide, px, 0.067, toe + 0.122, 0.057, 0.061, 0.084)
          scaleBlade(g, plate, [px, 0.12, toe + 0.123], [px, 0.078, toe + 0.196], 0.041, 0.014)
        }
      })
    orb(g, plate, x * 1.32, 0.098, toe, 0.116, 0.095, 0.134)
    for (let i = -1; i <= 1; i++) {
      const px = x * 1.32 + i * 0.063
      orb(g, hide, px, 0.071, toe + 0.081, 0.047, 0.061, 0.084)
      spine(
        g,
        bone,
        [px, 0.074, toe + (guard ? 0.159 : 0.139)],
        [px, 0.056, toe + (guard ? 0.211 : 0.188)],
        [px + i * 0.015, 0.005, toe + (guard ? 0.259 : 0.232)],
        0.03,
      )
    }
  }
  function tail(z) {
    if (anatomy.tail === 'none') return
    const g = joint(body, 0, 0.96, z)
    g.name = 'Barbed tail'
    if (form) g.scale.x = form.width
    const curve = sweep(
      g,
      plate,
      [
        [0, 0, 0],
        [0.153, -0.317, -0.474],
        [0.568, -0.706, -0.589],
        [1.006, -0.692, -0.247],
        [1.169, -0.38, 0.149],
        [1.063, -0.143, 0.316],
      ],
      [0.098, 0.079, 0.059, 0.041, 0.023, 0.009],
    )
    if (anatomy.tail === 'spined') {
      for (let i = 0; i < 5; i++) {
        const { x, y, z } = curve.getPoint(0.61 + i * 0.057)
        spine(g, plate, [x, y, z], [x + 0.053, y - 0.012, z], [x + 0.104, y + 0.009, z + 0.031], 0.031)
      }
    }
    spine(g, hide, [1.117, -0.201, 0.278], [1.075, -0.142, 0.308], [0.983, 0.043, 0.461], 0.065)
    moves.push((t) => {
      const wag =
        0.32 * sin(t * 1.3) * (1 - fatigue) + 0.34 * (pose.friendly + pose.playing + welcome) * sin(t * 6)
      // A quadruped starts close to the back bars. At full wag even
      // the tucked barb can swing behind the hip. Ease the final part
      // of the outward turn instead of snapping against the wall.
      g.rotation.y =
        boundary.room === 'hall' && rig === 'quadruped' && wag > 0.24
          ? 0.24 + 0.36 * Math.tanh((wag - 0.24) / 0.36)
          : wag
      // Tuck the barb over the high tread when returning from patrol.
      const tucked = boundary.room === 'gallery' ? 0.19 : boundary.room ? 0.096 : 0
      g.rotation.z = tucked + 0.072 * (pose.friendly + pose.playing) * (1 + sin(t * 5))
    })
  }
  function imp() {
    for (const s of sides) foot(body, s * 0.194, 0, false)
    tail(-0.093)
    const chest = joint(body, 0, 1.01, 0)
    if (!metallic) torsos.set(chest, false)
    orb(chest, plate, 0, 0, 0, 0.249, 0.19, 0.182)
    ring(chest, brass, 0, 0.023, 0, 0.215, 0.014, PI / 2)
    for (let i = -3; i <= 3; i++) {
      const x = 0.055 * i
      spine(
        chest,
        plate,
        [x, 0.04, 0.173],
        [x * 1.1, -0.102, 0.202],
        [x * 1.3, -0.252 + 0.04 * Math.abs(i), 0.247],
        0.044,
      )
    }
    sweep(
      chest,
      hide,
      [
        [0, 0, 0],
        [0, 0.218, -0.044],
        [0, 0.478, -0.027],
        [0, 0.628, 0.04],
        [0, 0.734, 0.11],
      ],
      [0.18, 0.17, 0.265, 0.194, 0.106],
    )
    for (const s of sides) {
      orb(chest, hide, s * 0.152, 0.533, 0.121, 0.19, 0.103, 0.126, s * 0.199)
      sweep(
        chest,
        plate,
        [
          [0, 0.54, 0.225],
          [s * 0.18, 0.59, 0.22],
          [s * 0.359, 0.652, 0.083],
          [s * 0.437, 0.59, 0.003],
        ],
        [0.018, 0.034, 0.057, 0],
      )
      sweep(
        chest,
        brass,
        [
          [0, 0.533, 0.251],
          [s * 0.17, 0.59, 0.241],
          [s * 0.359, 0.652, 0.138],
        ],
        [0.005, 0.009, 0],
      )
      for (let i = 0; i < 4; i++) {
        const y = 0.4 - i * 0.074
        sweep(
          chest,
          plate,
          [
            [s * (0.226 - i * 0.018), y, -0.056],
            [s * (0.185 - i * 0.02), y - 0.012, 0.116],
            [s * 0.036, y - 0.043, 0.189],
          ],
          [0.046, 0.045, 0.009],
        )
        orb(chest, hide, s * 0.054, y - 0.031, 0.133, 0.066, 0.049, 0.043)
      }
      if (anatomy.arms !== 0) arm(chest, s, 0.563)
      if (anatomy.arms === 4) arm(chest, s, 0.296, 0.73)
    }
    if (impGuard)
      details.push(() => {
        for (const s of sides) {
          for (let i = 0; i < 4; i++) {
            const x = s * (0.096 + i * 0.067)
            scaleBlade(
              chest,
              plate,
              [x, 0.581 + i * 0.017, 0.236 - i * 0.017],
              [x + s * 0.069, 0.498 + i * 0.014, 0.276 - i * 0.019],
              0.055,
              0.019,
            )
            jewel(chest, brass, x, 0.57 + i * 0.016, 0.254 - i * 0.016, 0.009, 0.021, -s * 0.5)
          }
          // Ligaments cover the transition from the breastplate to the pelvis.
          sweep(
            chest,
            hide,
            [
              [s * 0.21, 0.418, 0.04],
              [s * 0.16, 0.257, 0.107],
              [s * 0.156, 0.046, 0.128],
            ],
            [0.056, 0.065, 0.037],
          )
        }
      })
    wings(chest, 0.536, 1)
    if (avian && anatomy.wings === 4) wings(chest, 0.236, 0.74)
    for (const s of sides) {
      for (let j = 0; j < 2; j++) {
        sweep(
          chest,
          brass,
          [
            [0, 0.372 + j * 0.039, 0.246],
            [s * 0.182, 0.445 + j * 0.043, 0.248],
            [s * 0.311, 0.551 + j * 0.028, 0.143],
          ],
          [0.007, 0.006, 0.004],
        )
      }
      for (let i = 0; i < 4; i++) {
        jewel(chest, i === 1 ? bone : brass, s * 0.114, 0.354 - 0.077 * i, 0.207, 0.014, 0.042, -s * 0.84)
        jewel(chest, brass, s * (0.075 + 0.045 * i), 0.431 + i * 0.024, 0.248 - i * 0.002, 0.014, 0.023)
      }
    }
    brooch(chest, 0, 0.463, 0.258, 0.086)
    brooch(chest, 0, 0.02, 0.212, 0.053)
    glint(chest, 0, 0.463, 0.33, 0.24)
    const head = joint(chest, 0, 0.788, 0.139)
    face(head)
    gaze(head)
    moves.push((t, b, m) => {
      chest.rotation.x = b * 0.027 + 0.06 + 0.21 * fatigue + 0.135 * pose.feeding + 0.16 * pose.hungry
      chest.rotation.y = sin(0.96 * t) * 0.103 * (1 - fatigue) + 0.137 * pose.playing * cos(t * 5)
      chest.rotation.z = 0.057 * pose.playing * sin(5 * t) + 0.038 * pace * sin(stride)
      chest.scale.y = 1 + 0.028 * b + 0.047 * m
    })
  }
  function cerberus() {
    tail(-0.581)
    const trunk = joint(body, 0, 1.074, 0)
    if (equipment) houndEngine(equipment, trunk)
    if (!metallic) torsos.set(trunk, true)
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const y = -0.13 + i * 0.078
        const line = sweep(
          trunk,
          i === 1 ? plate : brass,
          [
            [0, y, 0.852],
            [s * 0.22, y + 0.058, 0.767],
            [s * 0.414, y + 0.15, 0.689],
            [s * 0.588, y + 0.358, 0.685],
          ],
          [0.021, 0.029, 0.016, 0.008],
        )
        if (i === 1)
          for (let j = 1; j < 10; j++) {
            const p = line.getPointAt(j / 11)
            jewel(trunk, j % 3 ? brass : bone, p.x, p.y, p.z + 0.018, 0.027, 0.044, 0.58 * s)
          }
      }
    }
    if (hound)
      details.push(() => {
        bake(trunk, ruff(true), hide)
        for (const s of sides) {
          for (let j = 0; j < 6; j++) {
            const k = j * 0.055
            scaleBlade(
              trunk,
              j % 2 ? hide : plate,
              [s * (0.083 + k), 0.08 + k * 0.5, 0.752 - k * 0.39],
              [s * (0.092 + k * 1.15), -0.373 + k * 0.61, 0.753 - k * 0.44],
              0.094,
              0.055,
            )
          }
          sweep(
            trunk,
            hide,
            [
              [s * 0.28, 0.212, 0.466],
              [s * 0.351, 0.016, 0.515],
              [s * 0.331, -0.269, 0.579],
            ],
            [0.169, 0.167, 0.123],
          )
        }
        for (let i = -2; i <= 2; i++)
          scaleBlade(
            trunk,
            plate,
            [i * 0.069, -0.051, 0.845],
            [i * 0.085, -0.428 + Math.abs(i) * 0.068, 0.734],
            0.077,
            0.032,
          )
      })
    brooch(trunk, 0, -0.099, 0.856, 0.112)
    sweep(
      trunk,
      plate,
      [
        [0, 0, -0.872],
        [0, -0.025, -0.579],
        [0, 0.026, -0.197],
        [0, 0.087, 0.321],
        [0, 0.12, 0.659],
      ],
      [0.015, 0.315, 0.285, 0.443, 0.238],
    )
    for (const s of sides) {
      foot(body, s * 0.27, -0.556, true)
      foot(body, s * 0.34, 0.464, false)
      orb(trunk, hide, s * 0.24, -0.05, 0.389, 0.215, 0.351, 0.306, s * 0.24)
      orb(trunk, hide, s * 0.191, -0.052, -0.536, 0.186, 0.274, 0.267, -s * 0.2)
      for (let i = 0; i < 6; i++) {
        const z = 0.45 - i * 0.17
        spine(
          trunk,
          plate,
          [s * 0.066, 0.26, z],
          [s * 0.16, 0.445, z - 0.109],
          [s * 0.179, 0.541, z - 0.194],
          0.084,
        )
      }
    }
    for (const i of heads === 3 ? [-1, 0, 1] : [0]) {
      const x = 0.53 * i,
        y = i ? 0.351 : 0.591,
        z = i ? 0.719 : 0.916
      sweep(
        trunk,
        hide,
        [
          [0, 0, 0.287],
          [x * 0.69, y * 0.613, z * 0.71],
          [x, y, z],
        ],
        [0.295, 0.247, 0.165],
      )
      const head = joint(trunk, x, y, z)
      head.scale.setScalar(i ? 1.24 : 1.44)
      const count = anatomy.eyes ?? (heads === 3 ? 6 : 2)
      face(head, true, heads === 1 ? count : !i || count === 6 ? 2 : 0)
      if (equipment) canineCasing(equipment, head, i)
      gaze(head, i * 0.513)
      ring(head, brass, 0, -0.08, -0.103, 0.18, 0.018, 0.517)
    }
    moves.push((t, b) => {
      trunk.position.y = 1.074 + b * 0.024 - 0.085 * fatigue + 0.031 * pace * sin(stride * 2)
      trunk.rotation.x = 0.15 * fatigue + 0.16 * pose.hungry + 0.17 * pose.feeding + 0.066 * chew
      trunk.rotation.z = 0.035 * pace * sin(stride)
    })
  }
  function wraith() {
    const cowl = joint(body, 0, 1.861, 0.094)
    gaze(cowl)
    orb(cowl, black, 0, 0, 0.039, 0.219, 0.248, 0.17)
    for (const s of sides) {
      sweep(
        cowl,
        plate,
        [
          [0, 0.292, 0.077],
          [s * 0.216, 0.165, 0.135],
          [s * 0.232, -0.062, 0.129],
          [s * 0.157, -0.31, 0.102],
        ],
        [0.065, 0.083, 0.05, 0.021],
      )
      sweep(
        cowl,
        brass,
        [
          [0, 0.326, 0.126],
          [s * 0.207, 0.17, 0.22],
          [s * 0.224, -0.025, 0.184],
          [s * 0.164, -0.34, 0.12],
        ],
        [0.016, 0.013, 0.008, 0],
      )
      for (let i = 0; i < Math.floor((anatomy.eyes ?? 2) / 2); i++) {
        eye(cowl, s * 0.067, -0.033 + i * 0.049, 0.207, 0.038, s * 0.21)
      }
      if (anatomy.arms !== 0) arm(body, s, 1.502, 1)
    }
    if (anatomy.eyes === 1) eye(cowl, 0, 0.023, 0.218, 0.073, 0)
    if (anatomy.eyes === 0) {
      // The faceless variant follows the charm with a suspended compass.
      const dial = joint(cowl, 0, 0.024, 0.225)
      ring(dial, brass, 0, 0, 0, 0.101, 0.005)
      ring(dial, fire, 0, 0, 0, 0.085, 0.002, 0, true)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        jewel(
          dial,
          i % 3 ? brass : bone,
          0.101 * sin(a),
          0.101 * cos(a),
          0,
          i % 3 ? 0.009 : 0.016,
          i % 3 ? 0.019 : 0.051,
          -a,
        )
      }
      brooch(dial, 0, 0, 0, 0.041)
      glint(dial, 0, 0, 0.037, 0.213)
      moves.push((t) => {
        dial.position.x = 0.032 * aimX * attentionWeight
        dial.position.y = 0.024 + 0.019 * aimY * attentionWeight
        dial.rotation.z = 0.16 * sin(t) - 0.47 * eyeYaw + 0.25 * welcome
        dial.scale.setScalar(1 + 0.09 * welcome - 0.15 * recoil)
      })
    }
    if (shade)
      details.push(() => {
        // Cover the raw top edge of both garments with one pleated yoke.
        // The narrow binding follows the same profile at a slight offset.
        function yoke(u, v, bias = 0) {
          const a = 2 * PI * u
          const r = 0.229 + 0.285 * sin(v * 1.86) + 0.008 * cos(14 * a) + bias
          return [r * sin(a), 1.71 - 0.19 * v + bias, r * cos(a)]
        }
        bake(body, panel(84, 6, yoke), hide)
        bake(
          body,
          panel(84, 1, (u, v) => yoke(u, 0.47 + v * 0.044, 0.004)),
          brass,
        )
        for (const s of sides) {
          // Folded hood and overlapping shoulder feathers frame the dial.
          for (let i = 0; i < 3; i++) {
            sweep(
              cowl,
              i === 1 ? brass : plate,
              [
                [s * 0.025, 0.29, 0.098],
                [s * (0.196 + 0.017 * i), 0.15, 0.2 - i * 0.032],
                [s * (0.237 + 0.022 * i), -0.086, 0.151 - i * 0.025],
                [s * (0.156 + 0.051 * i), -0.353, 0.147 - i * 0.012],
              ],
              i === 1 ? [0.005, 0.009, 0.007, 0] : [0.022, 0.031, 0.026, 0],
            )
          }
          for (let j = 0; j < 5; j++) {
            const x = 0.275 + j * 0.04
            scaleBlade(
              body,
              j % 2 ? hide : plate,
              [s * x, 1.66 - j * 0.011, 0.271 - j * 0.035],
              [s * (x + 0.138), 1.485 - j * 0.035, 0.234 - j * 0.016],
              0.092,
              0.047,
            )
            jewel(body, brass, s * (x + 0.051), 1.572 - j * 0.014, 0.302 - j * 0.028, 0.014, 0.04, -s * 0.46)
          }
        }
      })
    orb(cowl, plate, 0, 0.044, -0.058, 0.257, 0.276, 0.238)
    orb(body, plate, 0, 1.56, 0, 0.42, 0.154, 0.391)
    const halo = joint(body, 0, 1.9, -0.261)
    ring(halo, brass, 0, 0, 0, 0.5, 0.014)
    ring(halo, fire, 0, 0, 0, 0.471, 0.004, 0, true)
    ring(halo, brass, 0, 0, 0, 0.411, 0.006)
    for (let i = 0; i < 24; i++) {
      const angle = (i * PI) / 12,
        x = sin(angle),
        y = cos(angle),
        r = i % 2 ? 0.565 : 0.655
      spine(halo, brass, [x * 0.48, y * 0.48, 0], [x * 0.523, y * 0.523, 0.012], [x * r, y * r, 0], 0.017)
      jewel(halo, i % 2 ? bone : fire, x * 0.443, y * 0.443, 0, 0.016, 0.031, -angle, i % 2 === 0)
      if (!(i % 3)) {
        for (const s of sides) {
          const a = angle + (s * PI) / 12
          spine(
            halo,
            brass,
            [x * 0.61, y * 0.61, 0],
            [x * 0.541 + 0.024 * y * s, y * 0.541 - 0.024 * x * s, 0.012],
            [sin(a) * 0.497, cos(a) * 0.497, 0],
            0.012,
          )
        }
      }
    }
    moves.push((t) => {
      halo.rotation.z = t * 0.17
      halo.rotation.y = 0.146 * sin(t * 1.4) + eyeYaw * 0.58
      halo.position.y = 1.9 + 0.03 * sin(2 * t)
    })
    // Both layers use the same pleat phase so the outer mantle cannot
    // cut through the long robe. Only the free ends twist in the updraft.
    for (let layer = 0; layer < 2; layer++) {
      const robe = (u, v) => {
        const theta = u * 2 * PI
        const drop = (1 - v) * (layer ? 0.57 : 1)
        const a = theta + drop * drop * 0.58
        const hem = (0.122 * cos(9 * theta) + 0.059 * cos(17 * theta)) * (1 - v) ** 3
        const r =
          0.254 +
          0.13 * (1 - drop) ** 4 +
          0.274 * drop ** 2 +
          0.034 * cos(14 * theta) +
          0.011 * cos(28 * theta) +
          layer * 0.085
        return [r * sin(a), 1.577 - drop * 1.328 - hem, r * cos(a) - 0.211 * drop ** 2]
      }
      bake(body, panel(140, 16, robe), layer ? plate : hide, false, silkLane)
      // A continuous woven border that follows every fold of the cloth.
      const hem = panel(180, 1, (u, v) => {
        const [x, y, z] = robe(u, 0.034 + v * 0.018)
        return [x * 1.02, y, z * 1.02 + 0.004]
      })
      bake(body, hem, layer ? brass : fire, !layer)
    }
    for (let i = 0; i < 3; i++) {
      ring(body, brass, 0, 1.511 - i * 0.051, 0, 0.526 - i * 0.016, 0.011, 1.456)
    }
    for (const s of sides) {
      for (let i = 1; i < 9; i++) {
        const a = 0.17 * i
        const x = s * sin(a),
          z = cos(a)
        const y = 1.431 - 0.121 * z
        jewel(body, i % 3 ? brass : bone, x * 0.47, y, z * 0.461, 0.024, 0.035)
        jewel(
          body,
          i % 2 ? brass : fire,
          x * 0.446,
          y - 0.103,
          z * 0.439,
          0.014,
          i % 2 ? 0.081 : 0.054,
          -s * a * 0.25,
          i % 2 === 0,
        )
      }
      for (let i = 0; i < 4; i++) {
        jewel(
          cowl,
          brass,
          s * (0.051 + i * 0.036),
          0.257 - 0.025 * i,
          0.165 + 0.009 * i,
          0.014,
          0.04,
          s * 0.57,
        )
      }
    }
    brooch(body, 0, 1.323, 0.482, 0.098)
    glint(body, 0, 1.323, 0.563, 0.362)
  }
  function spider() {
    const head = joint(body, 0, 0.944, 0.1)
    head.name = 'Head'
    const face = joint(head, 0, -0.944, -0.1)
    feedingAnchor = joint(face, 0, 0.745, 0.58)
    if (equipment) netFrame(equipment, face)
    if (spinner) {
      dewWeb({ enclosed: () => boundary.room, joint, body, moves, pose, orb, sweep, jewel, brass, fire })
      spinnerMask({ joint, face, moves, pose, orb, sweep, jewel, brass, fire, anatomy })
    }
    orb(body, plate, 0, 1.179, -0.48, 0.616, 0.64, 0.768)
    orb(face, hide, 0, 0.944, 0.1, 0.414, 0.433, 0.562)
    for (let i = 0; i < 6; i++) {
      const z = -0.16 - i * 0.103
      for (const s of sides) {
        spine(body, hide, [0, 1.567, z], [s * 0.264, 1.71, z - 0.064], [s * 0.479, 1.838, z - 0.116], 0.091)
      }
    }
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const z = 0.464 - i * 0.316,
          x = s * (1.588 - 0.19 * Math.abs(i - 1.5))
        const foot = [x, 0.013, z * 2.78],
          knee = [x * 0.732, 1.985 - i * 0.121, z * 1.68]
        const leg = joint(body)
        joint(leg, s * 0.27, 0.916, z - (i === 0 ? 0.254 : 0)).name = 'Leg:' + s + ':' + i
        const legPhase = i * PI * 0.72 + (s < 0 ? PI : 0)
        stilts.set(leg, {
          origin: [s * 0.27, 0.916, z - (i === 0 ? 0.254 : 0)],
          knee,
          tip: foot,
          offset: legPhase,
        })
        const limb = sweep(
          leg,
          plate,
          [
            [s * 0.27, 0.916, z - (i === 0 ? 0.254 : 0)],
            [x * 0.566, 1.346, z * 1.32 - (i === 0 ? 0.093 : 0)],
            knee,
            [x * 0.928, 0.892, z * 2.457],
            foot,
          ],
          [0.125, 0.075, 0.103, 0.059, 0],
        )
        orb(leg, hide, ...knee, 0.121)
        if (equipment) relayJoint(equipment, leg, knee, s)
        if (spinner) {
          for (const d of [0.12, 0.18, 0.25, 0.362, 0.68, 0.81]) {
            const p = limb.getPointAt(d)
            const radius = 0.89 * (d < 0.26 ? 0.114 : d < 0.47 ? 0.108 : d < 0.72 ? 0.094 : 0.059)
            const circle = new T.TorusGeometry(radius, 0.012, 6, 24)
            const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), limb.getTangentAt(d))
            circle.applyQuaternion(q).translate(p.x, p.y, p.z)
            bake(leg, circle, brass)
          }
          jewel(leg, fire, knee[0], knee[1] + 0.027, knee[2] + 0.115, 0.034, 0.054, s * 0.22, true)
        }
        for (let j = 0; j < 3; j++) {
          const p = limb.getPoint(0.563 + j * 0.044).toArray()
          spine(
            leg,
            hide,
            p,
            [p[0] + s * 0.101, p[1] + 0.067, p[2]],
            [p[0] + s * 0.201, p[1] + 0.131, p[2]],
            0.048,
          )
        }
        spine(
          leg,
          bone,
          knee,
          [knee[0] + s * 0.077, knee[1] + 0.085, knee[2]],
          [knee[0] + s * 0.15, knee[1] + 0.164, knee[2]],
          0.052,
        )
        if (i * 2 < (anatomy.eyes ?? 8)) {
          // Follow the ellipsoid of the cephalothorax all the way round the temples.
          const x = s * (0.071 + 0.073 * i),
            y = 0.994 + i * 0.039
          const z = 0.1 + 0.562 * Math.sqrt(1 - (x / 0.414) ** 2 - ((y - 0.944) / 0.433) ** 2)
          const r = 0.061 - i * 0.005
          orb(face, brass, x, y, z - 0.012, r * 1.52, r * 1.09, r * 0.79, s * 0.3)
          eye(face, x, y, z + r * 0.61, r, s * (0.29 + i * 0.11))
        }
      }
      sweep(
        face,
        bone,
        [
          [s * 0.19, 0.872, 0.451],
          [s * 0.23, 0.66, 0.687],
          [s * 0.097, 0.503, 0.624],
        ],
        [0.099, 0.066, 0],
      )
    }
    if (anatomy.arms === 2) {
      for (const s of sides) arm(body, s, 1.103, 0.664)
    }
    if (anatomy.tail === 'stinger') {
      joint(body, 0, 1.3, -0.74).name = 'Tail mount'
      sweep(
        body,
        hide,
        [
          [0, 1.3, -0.74],
          [0, 2.1, -0.971],
          [0, 2.382, -0.42],
          [0, 2.053, 0.091],
        ],
        [0.132, 0.091, 0.11, 0],
        true,
      )
    }
    moves.push((t, b) => {
      body.scale.y *= 1 + 0.016 * b
      head.rotation.y = 0.62 * (eyeYaw + shake)
      head.rotation.x = 0.66 * (eyePitch + nod) - 0.18 * recoil + 0.036 * b
    })
  }
  function serpent() {
    const coils = [],
      radii = []
    for (let i = 0; i <= 32; i++) {
      const a = i / 32,
        x = 1.41 - a * 0.995
      coils.push([x * sin(a * 12.566), 0.178 + 0.427 * a, x * cos(a * 12.566)])
      radii.push(Math.min(0.181, a + 0.008))
    }
    coils.push([-0.331, 0.89, 0.217], [0.214, 1.391, -0.144], [0, 1.722, 0.186])
    radii.push(0.166, 0.184, 0.131)
    sweep(body, hide, coils, radii)
    joint(body, ...coils[32]).name = 'Tail mount'
    const hood = joint(body, 0, 1.722, 0.186)
    gaze(hood)
    hood.scale.setScalar(1.295)
    for (const s of sides) {
      orb(hood, plate, s * 0.204, -0.134, -0.101, 0.206, 0.373, 0.105, -s * 0.544)
      for (let i = 0; i < 5; i++)
        spine(
          hood,
          brass,
          [0, -0.214, 0],
          [s * 0.152, -0.177 + i * 0.048, 0.013],
          [s * 0.335, -0.122 + i * 0.073, 0.01],
          0.014,
        )
    }
    face(hood)
    if (heads === 3)
      for (const s of sides) {
        const centre = [s * 0.602, 1.542, -0.084]
        sweep(body, hide, [[0, 1.04, -0.071], [s * 0.337, 1.315, -0.102], centre], [0.166, 0.126, 0.103])
        const branch = joint(body, ...centre)
        face(branch, false, 0)
        gaze(branch, s * 0.33)
      }
    if (anatomy.arms === 2) {
      for (const s of sides) arm(hood, s, -0.221, 0.524)
    }
  }
  function wind(i, a, legs) {
    if (legs && i % (12 / legs) === 1) {
      const crank = joint(body)
      crank.rotation.y = a
      joint(crank, 0.411, 1, 0).name = 'Leg:' + i
      sweep(
        crank,
        brass,
        [
          [0.411, 1, 0],
          [0.773, 0.796, 0],
          [0.526, 0.347, 0],
          [0.725, 0.038, 0],
        ],
        [0.087, 0.049, 0.08, 0],
      )
      orb(crank, plate, 0.725, 0.056, 0, 0.091, 0.053, 0.079)
      if (curio || machine) {
        orb(crank, plate, 0.465, 0.973, 0, 0.105, 0.093, 0.092)
        orb(crank, plate, 0.763, 0.785, 0, 0.115, 0.114, 0.091)
        ring(crank, brass, 0.763, 0.785, 0.058, 0.081, 0.013)
        ring(crank, brass, 0.763, 0.785, -0.058, 0.081, 0.013)
        for (const s of sides) {
          orb(crank, brass, 0.763, 0.785, 0.086 * s, 0.044, 0.044, 0.022)
          orb(crank, fire, 0.763, 0.785, 0.109 * s, 0.016, 0.016, 0.009, 0, true)
        }
        sweep(
          crank,
          plate,
          [
            [0.561, 0.469, 0],
            [0.526, 0.347, 0],
            [0.554, 0.261, 0],
          ],
          [0.082, 0.085, 0.064],
        )
        orb(crank, brass, 0.538, 0.417, 0, 0.092, 0.03, 0.095, 0.173)
        orb(crank, brass, 0.54, 0.287, 0, 0.084, 0.029, 0.081, -0.32)
        orb(crank, brass, 0.708, 0.07, 0, 0.101, 0.027, 0.093)
        orb(crank, hide, 0.776, 0.079, 0, 0.065, 0.044, 0.078)
      }
      if (machine) machineTools.shin(crank)
      stilts.set(crank, {
        origin: [0.411, 1, 0],
        knee: [0.773, 0.796, 0],
        tip: [0.725, 0.056, 0],
        yaw: a,
        offset: Math.floor((i * legs) / 12) * PI,
        mechanical: true,
      })
    }
  }
  function abyss() {
    const mechanical = rig === 'articulated_object'
    const legs = anatomy.legs ?? 4
    orb(body, plate, 0, 1.263, 0, 0.524, 0.592, 0.524)
    const iris = joint(body, 0, 1.28, 0)
    iris.name = 'Head'
    feedingAnchor = joint(iris, 0, 0, 0.573)
    const eyes = anatomy.eyes ?? 2
    orb(iris, black, 0, 0, 0.481, 0.296, 0.302, 0.093)
    if (eyes === 0) {
      brooch(iris, 0, 0, 0.568, 0.13)
    } else {
      for (const s of sides)
        for (let j = 0; j < eyes / 2; j++) {
          const x = s * (0.11 + 0.029 * j),
            y = (eyes > 2 ? j - 1 : 0) * 0.092
          const z = 0.481 + 0.093 * Math.sqrt(1 - (x / 0.296) ** 2 - (y / 0.302) ** 2)
          eye(iris, x, y, z, eyes === 2 ? 0.083 : 0.064, 0.173 * s)
        }
    }
    ring(iris, brass, 0, 0, 0.477, 0.302, 0.021)
    if (mechanical && anatomy.head === 'mask') {
      for (const s of sides)
        for (let i = 0; i < 5; i++)
          jewel(
            iris,
            i % 2 ? bone : brass,
            s * (0.092 + 0.048 * i),
            0.256 - 0.061 * i,
            0.482,
            0.065,
            0.143,
            -s * 0.62,
          )
    }
    for (const s of sides)
      for (let j = 0; j < (anatomy.arms ?? 0) / 2; j++) {
        const shoulder = joint(body, s * 0.188, 0, 0.109)
        arm(shoulder, s, 1.27 - j * 0.31, j ? 0.71 : 0.96)
      }
    moves.push((t) => {
      iris.rotation.y = eyeYaw + 0.062 * sin(t * 2.5) + shake
      iris.rotation.x = eyePitch + 0.092 * chew + nod - 0.16 * recoil
      iris.rotation.z = 0.074 * sin(t * 1.41) + 0.31 * pose.sleeping
    })
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      if (mechanical) {
        // The twelve immobile points share the shell draw. Only the cranks
        // need separate transforms, even on the four-legged variant.
        const crown = (r, h) => [r * cos(a), h, -r * sin(a)]
        spine(body, brass, crown(0.371, 1.639), crown(0.548, 1.873), crown(0.725, 2.191), 0.077)
        wind(i, a, legs)
      } else {
        const limb = joint(body)
        limb.rotation.y = a
        const len = random() * 0.271
        sweep(
          limb,
          hide,
          [
            [0.324, 1.233, 0],
            [0.632, 0.813, 0.073],
            [0.799, 0.34, -0.143],
            [1.255, 0.606, 0.037],
            [1.209, 1.014 + len, 0.097],
            [0.98, 1.212 + len, 0.165],
          ],
          [0.148, 0.111, 0.084, 0.063, 0.034, 0],
        )
        moves.push((t, b) => {
          limb.rotation.y = a + (0.117 + 0.089 * pose.playing) * sin(t + a)
          limb.scale.y = 1 + 0.105 * b * sin(a) + 0.11 * pose.friendly
          limb.rotation.z = 0.067 * pose.agitated * sin(8 * t + a)
        })
      }
    }
    if (mechanical) {
      for (let i = 0; i < 3; i++) {
        const gyre = joint(body, 0, 1.259, 0)
        ring(gyre, brass, 0, 0, 0, 0.68 + i * 0.126, 0.023, PI * 0.401 + i * 0.215)
        moves.push((t) => {
          gyre.rotation.z = 0.313 * sin(t + i * 1.52)
        })
      }
    } else {
      for (let i = 0; i < 21; i++) {
        const a = (i * PI) / 10.5,
          h = 1.313 + random() * 0.229
        orb(body, hide, 0.412 * sin(a), h, 0.412 * cos(a), 0.128, 0.175, 0.105)
      }
    }
  }

  const build = {
    biped: imp,
    flying: imp,
    quadruped: cerberus,
    floating: wraith,
    serpentine: serpent,
    arachnid: spider,
    amorphous: abyss,
    articulated_object: abyss,
  }
  const machineTools = machine
    ? instrumentKit({
        kind: machine[0],
        anatomy,
        body,
        pose,
        moves,
        gaze,
        joint,
        bake,
        panel,
        sweep,
        orb,
        brooch,
        ring,
        jewel,
        eye,
        glint,
        hide,
        plate,
        fire,
        brass,
      })
    : null
  const equipment = machine && rig !== 'articulated_object' ? machineTools : null
  let mantle
  if (specimen) {
    group.name = 'Creature:' + family
    ornament = true
    feedingAnchor = specimen.builder({
      ...specimen,
      family,
      heads,
      anatomy,
      body,
      pose,
      moves,
      gaze,
      joint,
      bake,
      panel,
      orb,
      jewel,
      glint,
      brooch,
      ring,
      sweep,
      spine,
      scaleBlade,
      paws,
      legs,
      eye,
      hide,
      plate,
      fire,
      brass,
      bone,
      black,
      random,
      enclosure: () => boundary.room,
      stilt: (leg, plan) => stilts.set(leg, plan),
      cluster: (root, part) => {
        if (!clusters.has(root)) clusters.set(root, new Set())
        clusters.get(root).add(part)
      },
      flex: (parent, name, deform, weight) => {
        if (!flexures.has(parent)) flexures.set(parent, [])
        flexures.get(parent).push({ name, deform, weight })
      },
      live: (chest) => torsos.set(chest, rig === 'quadruped'),
    })
    ornament = false
  } else if (machine && !equipment) {
    group.name = 'Creature:' + family
    feedingAnchor = dynamo(machineTools)
    for (let i = 0; i < 12; i++) wind(i, (i * PI) / 6, anatomy.legs ?? 4)
  } else if (curio) {
    group.name = 'Creature:' + family
    feedingAnchor = castCurio({
      kind: curio[0],
      anatomy,
      body,
      pose,
      moves,
      gaze,
      joint,
      bake,
      panel,
      sweep,
      orb,
      brooch,
      ring,
      jewel,
      eye,
      hide,
      plate,
      fire,
      brass,
    })
    for (let i = 0; i < 12; i++) wind(i, (i * PI) / 6, anatomy.legs ?? 4)
  } else if (toy) {
    group.name = 'Creature:' + family
    feedingAnchor = pocketCreature({
      rig,
      kind: toy[1],
      heads,
      anatomy,
      body,
      pose,
      moves,
      gaze,
      joint,
      bake,
      panel,
      orb,
      jewel,
      glint,
      brooch,
      ring,
      sweep,
      pupils,
      paws,
      legs,
      hide,
      plate,
      fire,
      brass,
      bone,
      black,
      eyelids,
      irisState,
      expressionState,
      random,
    })
  } else if (manta || butterfly) {
    group.name = 'Creature:' + family
    const make = butterfly ? makeButterfly : makeManta
    const specimen = make({
      joint,
      body,
      anatomy,
      palette,
      moves,
      pose,
      gaze,
      bake,
      panel,
      orb,
      jewel,
      glint,
      brooch,
      sweep,
      eye,
      bump,
      resonance,
      phaseLight,
      random,
    })
    feedingAnchor = specimen.mouth
    mantle = specimen.material
  } else if (dragon) {
    group.name = 'Creature:REP-110'
    feedingAnchor = makeDragon({
      enclosure: () => boundary.room,
      body,
      anatomy,
      moves,
      pose,
      joint,
      bake,
      panel,
      orb,
      jewel,
      brooch,
      glint,
      eye,
      gaze,
      skin: hide,
      dark: plate,
      fire,
      sail: palette[3],
      light: palette[4],
      gold: brass,
      ivory: bone,
    })
  } else if (visitor) {
    group.name = 'Creature:' + family
    feedingAnchor = wayfarer({
      visitor,
      enclosure: () => boundary.room,
      body,
      anatomy,
      pose,
      moves,
      joint,
      arm,
      foot,
      tail,
      eye,
      gaze,
      bake,
      panel,
      orb,
      glint,
      jewel,
      brooch,
      ring,
      sweep,
      hide,
      plate,
      fire,
      brass,
      bone,
      black,
      live: (chest) => torsos.set(chest, false),
    })
  } else if (colonyPlan) {
    group.name = 'Creature:' + family
    ornament = true
    feedingAnchor = colony({
      pattern: colonyPlan,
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
      hide,
      plate,
      fire,
      brass,
      bone,
      enclosure: () => boundary.room,
    })
    ornament = false
  } else if (flower || puppet) {
    group.name = 'Creature:' + family
    const make = flower ? orchid : porcelain
    feedingAnchor = make({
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
      bone,
      surface,
    })
  } else build[rig]()

  if (
    !specimen &&
    !toy &&
    !puppet &&
    !flower &&
    !colonyPlan &&
    ['cable', 'mist', 'tendril'].includes(anatomy.tail)
  ) {
    const stalk = joint(body, 0, 1.207, -0.294)
    stalk.name = 'Tail mount'
    const cable = anatomy.tail === 'cable'
    sweep(
      stalk,
      cable ? plate : hide,
      [
        [0, 0, 0],
        [0.159, -0.13, -0.39],
        [-0.18, -0.34, -0.726],
        [-0.41, -0.49, -0.81],
        [-0.51, -0.39, -0.967],
      ],
      [0.109, 0.071, 0.061, 0.042, 0.024],
    )
    jewel(stalk, brass, -0.51, -0.39, -0.967, 0.046, 0.09)
    moves.push((t) => {
      // Coil the trailing tip in the rear alcove. Leave its root fixed.
      stalk.scale.setScalar(boundary.room === 'hall' ? 0.59 : 1)
      stalk.rotation.x = boundary.room === 'hall' ? 0.39 : 0
      stalk.rotation.y = 0.31 * sin(1.23 * t) + 0.18 * pose.playing * sin(t * 3)
    })
  }
  let mount
  if (form) {
    const head = group.getObjectByName('Head')
    mount = ['amorphous', 'articulated_object', 'arachnid'].includes(rig) ? body : head
    if (specimen) {
      const [x, y, z, size] = head.userData.crestMount
      mount = joint(head, x, y, z)
      mount.scale.setScalar(size)
    }
    if (toy) {
      // A small live crest peeks out just behind the cap.
      mount = joint(head, 0, head.userData.bonnet, -0.104)
      mount.scale.setScalar(0.69)
    }
    if (visitor) {
      mount = joint(head, 0, 0.137, -0.09)
      mount.scale.setScalar(0.71)
    }
    if (curio) {
      mount = joint(head, 0, head.userData.cap - 0.655, head.userData.crestDepth)
      mount.scale.setScalar(0.43)
    }
    if (machine && !equipment) {
      mount = joint(head, 0, head.userData.cap - 0.561, -0.107)
      mount.scale.setScalar(0.371)
    }
    if (puppet) mount = joint(head, 0, -1.47, -0.172)
    if (colonyPlan) {
      mount = joint(group.getObjectByName('Mantle'), 0, -0.415, -0.036)
      mount.scale.setScalar(0.497)
    }
    if (flower) mount = joint(body, 0, -0.076, -0.333)
    if (head) head.scale.x *= form.radius
    details.push(() => growCrest(mount, rig, form, { panel, bake, hide, sweep, orb, brass }))
  }
  // Distinguish variants sharing an onBeforeCompile callback in Three's
  // program cache. Metallic mutations have no transmitting tissue.
  if (!metallic) {
    if (manta || flower || colonyPlan || specimen || rig === 'biped' || (avian && !butterfly))
      surface.defines.THIN_MEMBRANE = 1
    if (mantle) mantle.defines.THIN_MEMBRANE = 1
  }

  // The particles are local to the moving snout so that every ration
  // reaches its target even during a nod or a turn towards the player.
  const ration = new T.BufferGeometry()
  const specks = new T.BufferAttribute(new Float32Array(26 * 3), 3).setUsage(T.DynamicDrawUsage)
  ration.setAttribute('position', specks)
  ration.boundingSphere = new T.Sphere(new T.Vector3(), 1.1)
  const food = new T.Points(
    ration,
    new T.PointsMaterial({
      size: 0.093,
      map: gradient,
      color: 0xffd77e,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  feedingAnchor.add(food)
  moves.push((t) => {
    food.visible = pose.feeding > 0.02
    if (!food.visible) return
    food.material.opacity = pose.feeding
    for (let i = 0; i < specks.count; i++) {
      const u = 1 - ((i / specks.count + t * 1.16) % 1)
      const angle = 6 * u + 2.4 * i
      const r = u * (0.07 + 0.063 * sin(i * 1.67))
      specks.setXYZ(i, r * cos(angle), r * sin(angle) - 0.29 * u * u, 0.65 * u)
    }
    specks.needsUpdate = true
  })
  // Consume the same seed sequence before adding the optional ornaments.
  // In particular, head poses and breathing keep their previous offsets.
  const phase = random() * PI * 2
  ornament = true
  for (const detail of details) detail()
  details.length = 0
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3, 2.3),
    guard || paws.length
      ? contactMaterial(paws)
      : new T.MeshBasicMaterial({
          map: gradient,
          color: 0x000000,
          depthWrite: false,
          transparent: true,
        }),
  )
  shadow.rotation.x = -PI / 2
  if (guard || paws.length) {
    shadow.name = 'Ground contact'
    shadow.rotation.order = 'YXZ'
    shadow.renderOrder = 2
  }
  shadow.position.y = 0.012
  group.add(shadow)
  const boundary = habitat(group, paws, rig, family)
  // Only articulated joints need separate draws, irrespective of how many
  // teeth, fingers, spines or other surface details were generated.
  for (const [root, links] of clusters) bindCluster(root, links, batches, [surface, lit])
  clusters.clear()
  for (const [parent, parts] of batches) {
    for (const [i, geometries] of parts.entries()) {
      if (!geometries.length) continue
      const geometry = mergeGeometries(geometries)
      registerBatch(geometry, geometries)
      const wing = wingsAt.has(parent) && !i
      const tail = parent.name === 'Barbed tail' && !i
      // Corneas and gemstones are in the emissive batch. Give them
      // the same skinning as their sockets and mounts, before applying fur.
      const face = faces.has(parent)
      if (face) expression(geometry, faces.get(parent), i ? 'Socket' : 'Brow')
      const elbow = !i && arms.get(parent)
      if (elbow) flexArm(geometry)
      if (wing) foldWing(geometry)
      if (wing || tail) articulation(geometry, wing)
      const chest = torsos.has(parent)
      if (chest) inhale(geometry, torsos.get(parent))
      const hair = !i && hound && (face || chest)
      if (hair) comb(geometry, chest)
      const crown = parent === mount && !i
      if (crown) bendCrest(geometry, form)
      // A bend can drive several merged opaque and emissive batches. Build
      // identical displacement fields before LOD reduction to avoid drift.
      const fields = flexures.get(parent)
      if (fields) for (const { name, deform } of fields) shape(geometry, deform, name)
      const leg = !i && legs.has(parent) ? bindLeg(geometry, surface, legs.get(parent)) : null
      const hinge = stilts.get(parent)
      // The luminous stud travels with the spinner's knee. Reuse that
      // bone instead of solving a second skeleton for a single jewel.
      if (hinge && i) {
        const stud = new T.Mesh(geometry, lit)
        stud.position.fromArray(hinge.knee).negate()
        hinge.bone.add(stud)
        continue
      }
      const stilt = hinge && bindStilt(geometry, surface, hinge)
      if (stilt) hinge.bone = stilt.mesh.skeleton.bones[1]
      const mesh = leg?.mesh ?? stilt?.mesh ?? new T.Mesh(geometry, i ? lit : surface)
      if (fields)
        for (const { name, weight } of fields) {
          const index = mesh.morphTargetDictionary[name]
          moves.push((t, b, m) => {
            mesh.morphTargetInfluences[index] = weight(t, b, m)
          })
        }
      if (stilt) moves.push(() => stilt.solve(body, stride, pace, boundary))
      if (!i) mesh.castShadow = mesh.receiveShadow = true
      if (crown)
        moves.push((t, b, m) => {
          const movement =
            0.49 * sin(2.14 * t + form.delay) + 0.17 * b + 0.26 * pace * sin(stride + form.delay)
          mesh.morphTargetInfluences[mesh.morphTargetDictionary.Crest] = T.MathUtils.clamp(
            movement * (1 - fatigue) - 0.58 * fatigue + 0.44 * m + 0.52 * recoil - 0.55 * welcome,
            -1,
            1,
          )
        })
      if (elbow)
        moves.push(() => {
          const load = Math.hypot(elbow.rotation.x, elbow.rotation.y)
          mesh.morphTargetInfluences[mesh.morphTargetDictionary.Biceps] = T.MathUtils.clamp(
            load * 1.12 + 0.14 * pose.agitated,
            0,
            1,
          )
        })
      if (leg) moves.push(() => leg.solve(body, stride, pace, boundary, journey))
      if (face)
        moves.push((t, b, m) => {
          mesh.morphTargetInfluences[0] = T.MathUtils.clamp(
            0.113 * b +
              0.85 * welcome -
              0.934 * recoil -
              0.55 * m -
              0.21 * fatigue +
              0.23 * pose.hungry +
              0.23 * pose.friendly,
            -1,
            1,
          )
        })
      if (hair) {
        const delay = chest ? -0.7 : 0.69 * parent.position.x
        moves.push((t, b, m) => {
          const ripple = sin(4.3 * t + delay) + 0.37 * sin(7.7 * t - 0.85 + delay)
          mesh.morphTargetInfluences[1] = T.MathUtils.clamp(
            (1 - fatigue) * (0.26 * ripple + 0.177 * b + 0.46 * pace * sin(2 * stride + delay)) +
              0.18 * m +
              0.43 * recoil -
              0.35 * welcome,
            -1,
            1,
          )
        })
      }
      if (tail)
        moves.push((t) => {
          const angle = t * 2.18 + 0.53 * pose.playing * sin(stride)
          const amp = (1 - fatigue) * (0.38 + 0.45 * pace + 0.16 * welcome)
          mesh.morphTargetInfluences[0] = amp * sin(angle)
          mesh.morphTargetInfluences[1] = amp * cos(angle)
        })
      if (chest)
        moves.push((t, breath, mood) => {
          mesh.morphTargetInfluences[0] = T.MathUtils.clamp(0.42 + 0.33 * breath + 0.2 * mood, 0, 1)
        })
      if (wing) {
        const side = Math.sign(parent.position.x)
        moves.push((t) => {
          // The trailing edge lags the wrist, folds in sleep, opens on alert.
          const follow = 0.18 * sin(2.42 * t - 0.89 + side * 0.17) + 0.053 * sin(4.84 * t - 1.42)
          const stroke = 0.16 * pose.playing * sin(t * 6 - 0.87)
          mesh.morphTargetInfluences[0] = T.MathUtils.clamp(
            0.29 +
              follow * (1 - fatigue) +
              0.61 * fatigue +
              0.18 * recoil -
              0.18 * welcome -
              0.14 * pose.agitated +
              stroke,
            0,
            1,
          )
        })
      }
      parent.add(mesh)
      if (wing || tail) moves.push(avoidFrame(mesh, group, boundary))
    }
  }
  batches.clear()
  const size = T.MathUtils.clamp((anatomy.scale_percent ?? 100) / 100, 0.75, 1.5)
  const resolution = detailRig(group, size)
  const hover =
    manta ||
    avian ||
    spectral ||
    rig === 'amorphous' ||
    (rig === 'articulated_object' && !(anatomy.legs ?? (puppet ? 2 : 4)))
  const headHeight = rig === 'arachnid' || rig === 'amorphous' || rig === 'articulated_object' ? 1.16 : 1.72

  function trackObserver(dt) {
    // The main scene supplies its camera as a sibling. A detached viewer
    // such as a catalogue portrait simply keeps the independent gaze loop.
    if (observer?.parent !== group.parent) observer = group.parent?.children.find((child) => child.isCamera)
    let yaw = 0,
      pitch = 0
    if (observer && group.scale.x > 0.05) {
      observer.getWorldPosition(gazeTarget)
      group.worldToLocal(gazeTarget)
      const { x, y, z } = gazeTarget
      if (z > 0.1 && Math.hypot(x, z) < 8) {
        yaw = T.MathUtils.clamp(Math.atan2(x, z), -0.46, 0.46)
        pitch = T.MathUtils.clamp(Math.atan2(headHeight * size - y, Math.hypot(x, z)), -0.24, 0.22)
      }
    }
    const rate = 4.2 + 7 * attentionWeight
    yaw = T.MathUtils.lerp(yaw, 0.52 * aimX, attentionWeight)
    pitch = T.MathUtils.lerp(pitch, -0.37 * aimY, attentionWeight)
    eyeYaw = T.MathUtils.damp(eyeYaw, yaw, rate, dt)
    eyePitch = T.MathUtils.damp(eyePitch, pitch, rate, dt)
  }
  function update(t, dt, behavior = 'idle', walk = null) {
    journey = walk
    phaseLight.value = t
    const active = behavior === 'escaped' ? 'agitated' : behavior === 'seeking_energy' ? 'hungry' : behavior
    for (const name of channels) {
      pose[name] = T.MathUtils.damp(pose[name], Number(name === active), 5, dt)
    }
    const time = t * (form?.beat ?? 1) + phase
    fatigue = pose.sleeping + 0.51 * pose.resting + 0.85 * pose.hiding + 0.23 * pose.bored
    focus = pose.friendly + 0.9 * pose.playing + 0.6 * pose.exploring
    const tension = pose.agitated + 0.52 * pose.patrolling + 0.36 * pose.playing
    const breath = (0.97 - 0.52 * fatigue) * sin(time * 2.42) + 0.47 * pose.agitated * sin(7.5 * time)
    pace = pose.patrolling + 0.5 * pose.exploring + 0.85 * pose.playing + 0.44 * pose.agitated
    stride += dt * (form?.beat ?? 1) * (4.4 + 3.2 * pose.playing + 2.6 * pose.agitated)
    if (walk) {
      stride = walk.phase * (2 * PI)
      pace = walk.pace
    }
    chew = pose.feeding * (0.5 + 0.5 * sin(9 * time))
    attentionWeight = T.MathUtils.damp(attentionWeight, weight, 15, dt)
    welcome = T.MathUtils.damp(welcome, reaction === 'accept' ? weight : 0, 9, dt)
    recoil = T.MathUtils.damp(recoil, reaction === 'refuse' ? weight : 0, 11, dt)
    responseTime += dt
    nod = welcome * (0.12 - 0.29 * cos(10 * responseTime))
    shake = recoil * 0.37 * sin(14 * responseTime)
    trackObserver(dt)
    const blink = (cycle) => Math.max(0, 1 - Math.abs(cycle - 0.13) / 0.13)
    eyelids.value.set(blink(time % 4.7), blink((time + 0.57) % 4.09), blink((time + 1.22) % 5.37))
    expressionState.value.set(
      Math.min(1, welcome + 0.79 * pose.friendly + 0.53 * pose.playing),
      Math.min(1, recoil + pose.agitated),
      fatigue,
      metallic || spectral ? 0 : 1,
    )
    irisState.value.set(
      aimX * attentionWeight * 0.33 + 0.045 * sin(time * 2.7),
      aimY * attentionWeight * 0.15,
      Math.max(pose.sleeping * (1 - attentionWeight), 0.38 * recoil),
      butterfly || toy ? 1.17 - welcome * 0.25 + 0.35 * recoil : 2.85 - welcome * 1.25 + 0.7 * recoil,
    )
    // Short, local paths preserve habitat boundaries. The parent transform
    // remains reserved for placement, manifestation and portrait inspection.
    const loop = time * 1.14
    const leap = Math.max(0, sin(6 * time))
    const bob = hover ? (0.113 + 0.069 * sin(time * 1.89)) * (1 - fatigue) : 0
    const play = 0.132 * pose.playing * 4 * leap * (1 - leap * 0.68)
    body.position.set(
      0.215 * pose.patrolling * sin(loop) +
        0.113 * pose.exploring * cos(loop) +
        0.079 * pose.playing * sin(time * 3),
      bob + play * (hover ? 0.38 : 1),
      -0.166 * pose.hiding +
        0.135 * pose.friendly +
        0.082 * pose.feeding +
        0.051 * pose.agitated * sin(6 * time) +
        0.062 * pose.patrolling * cos(loop * 2),
    )
    body.rotation.y =
      0.38 * pose.patrolling * cos(loop) +
      0.28 * pose.exploring * sin(loop) +
      0.48 * pose.hiding +
      0.16 * pose.bored * sin(2 * time) +
      0.154 * pose.playing * sin(3 * time) +
      0.063 * pose.agitated * sin(5 * time) +
      0.25 * eyeYaw
    body.scale.set(
      size,
      size * (1 - 0.132 * fatigue - 0.055 * pose.hungry - 0.04 * chew - 0.027 * pose.agitated * breath),
      size,
    )
    body.rotation.y *= 1 - 0.76 * attentionWeight
    body.position.z += 0.088 * welcome - 0.155 * recoil
    if (walk) {
      body.position.set(walk.x, 0, walk.z)
      body.rotation.y = walk.yaw
      body.scale.setScalar(size)
    }
    boundary.place(body)
    // Keep room for the suspended rear talons as the wing beat slows.
    if (dragon && boundary.room) body.position.y += body.scale.y * (0.051 + 0.098 * fatigue)
    shadow.position.x = body.position.x
    shadow.position.z = body.position.z
    if (guard || paws.length) {
      shadow.scale.setScalar(body.scale.x)
      shadow.rotation.y = body.rotation.y
      shadow.material.uniforms.clearance.value = Math.max(0, body.position.y)
    } else shadow.material.opacity = 0.94 - body.position.y
    aura.opacity = (0.79 + 0.14 * breath) * (1 - 0.9 * pose.sleeping)
    lit.color.setScalar(1 - 0.8 * pose.sleeping + 0.17 * tension)
    for (const move of moves) move(time, breath, tension - fatigue * 0.67)
  }
  update(0, 0)
  const focusPoint = new T.Vector3()
  function portraitFocus(out) {
    const head = group.getObjectByName('Head')
    const pair = pupils.filter(({ g }) => g === head || ((toy || specimen) && g.parent === head))
    const points = pair.length ? pair : pupils
    if (!points.length) {
      if (head) return head.getWorldPosition(out)
      return group.localToWorld(out.set(0, headHeight * size, 0.08))
    }
    out.set(0, 0, 0)
    let weight = 0
    for (const eye of points) {
      const w = eye.size * eye.size
      out.addScaledVector(eye.g.localToWorld(focusPoint.copy(eye.point)), w)
      weight += w
    }
    return out.multiplyScalar(1 / weight)
  }
  return {
    portraitFocus,
    get sockets() {
      return (attachments ??= attachmentList(group, feedingAnchor, pupils, rig, mount, form))
    },
    reflectLamp(direction, tint) {
      eyeLamp.value.copy(direction).normalize()
      eyeTint.value.copy(tint)
    },
    group,
    attention,
    userData: group.userData,
    resonance,
    update,
    enclose: boundary.enclose,
    detail: resolution.detail,
    dispose() {
      boundary.enclose(null)
      resolution.dispose()
      group.removeFromParent()
      group.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose()
        if (o.isInstancedMesh) o.dispose()
        if (o.isMesh) o.geometry.dispose()
      })
      mantle?.dispose()
      for (const asset of [bump, gradient, lit, surface, aura, shadow.material, ration, food.material])
        asset.dispose()
    },
  }
}
