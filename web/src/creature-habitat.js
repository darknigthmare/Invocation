import * as T from 'three'
import { mineralSurface } from './mineral.js'
import { polish } from './polish.js'

const { smoothstep, clamp } = T.MathUtils
// Gallery dimensions in metres. The visible slate treads and both feet
// sample the same profile. The brass riser is intentionally vertical.
const foot = -0.68,
  crest = 0.04,
  edge = 0.38,
  rise = 0.072,
  step = 0.045
const ramp = (x) => rise * clamp((x - foot) / (crest - foot), 0, 1)
export const floorHeight = (x) => ramp(x) + (x >= edge ? step : 0)
const profile = [
  [-1.11, 0],
  [-1.082, 0],
  [foot, 0],
  [crest, rise],
  [edge - 0.021, rise],
  [edge, rise],
  [edge, rise + step],
  [edge + 0.022, rise + step],
  [1.082, rise + step],
  [1.11, rise + step],
]

function platform(pads, maps) {
  const vertices = [],
    colors = [],
    indices = []
  const slate = new T.Color(0x42404c),
    gold = new T.Color(0xad7844),
    lip = new T.Color(0x231e32)
  function face(a, b, c, d, material) {
    const first = vertices.length / 3
    for (const point of [a, b, c, d]) {
      vertices.push(...point)
      colors.push(material.r, material.g, material.b)
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const depth = 1.11
  for (let i = 1; i < profile.length; i++) {
    const [x, y] = profile[i - 1],
      [u, v] = profile[i]
    const trim = u - x < 0.04
    for (const s of [-1, 1]) {
      const z = depth * s
      face([x, y, z], [u, v, z], [u, -0.024, z], [x, -0.024, z], trim ? gold : lip)
      face([x, y, z], [u, v, z], [u, v, z - 0.022 * s], [x, y, z - 0.022 * s], gold)
    }
    face([x, y, 1.088], [u, v, 1.088], [u, v, -1.088], [x, y, -1.088], trim ? gold : slate)
  }
  face(
    [1.11, -0.024, depth],
    [1.11, -0.024, -depth],
    [1.11, rise + step, -depth],
    [1.11, rise + step, depth],
    gold,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.28,
    roughness: 0.52,
    side: T.DoubleSide,
  })
  finish.defines.PADS = pads.length
  if (maps) finish.defines.CUT_SLATE = 1
  finish.onBeforeCompile = (shader) => {
    shader.uniforms.contactPads = { value: pads }
    if (maps) Object.assign(shader.uniforms, maps)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 tile;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntile=position.xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 tile; uniform vec3 contactPads[PADS];
        #ifdef CUT_SLATE
          uniform sampler2D stone;
          ${mineralSurface}
        #endif`,
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        #ifdef CUT_SLATE
          vec2 uv0=tile*.906;
          vec4 wear=texture2D(finishMap, uv0);
          vec3 a=texture2D(stone,uv0).rgb;
          vec3 b=texture2D(stone,3.8*uv0).rgb;
          float cloud=.61*a.b+.34*b.b;
          float vein=pow(.5+.5*cos(dot(tile,vec2(8.7,14.1))+cloud*16.),21.);
          float rim=abs(max(abs(tile.x),abs(tile.y))-.996);
          vec2 corner=abs(abs(tile)-.91);
          float engraving=min(abs(rim-.04),min(rim,abs(corner.x+corner.y-.092)));
          float aa=max(.002,.57*fwidth(engraving));
          float foil=(1.-smoothstep(.004-aa,.004+aa,engraving))*min(1.,.004/aa);
          diffuseColor.rgb*=(.28+.79*cloud)*wear.r;
          diffuseColor.rgb+=vec3(.06,.069,.085)*vein*cloud;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.238,.067)*wear.b,foil);
        #endif
      `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        #ifdef CUT_SLATE
          roughnessFactor=clamp(wear.g+.063-.23*foil,.19,.77);
        #endif`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        #ifdef CUT_SLATE
          metalnessFactor=mix(.19,.89,foil);
        #endif`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        #ifdef CUT_SLATE
          normal=stoneNormal(-vViewPosition,normal,uv0,a.rg-.5+.38*(b.rg-.5),.21);
        #endif`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float occlusion=.31*exp(-2.2*dot(tile,tile));
        for(int i=0;i<PADS;i++){
          vec2 offset=(tile-contactPads[i].xy)*vec2(6.7,5.1);
          float d=dot(offset,offset);
          occlusion=max(occlusion, .8*exp(-d-12.*contactPads[i].z)+.21*exp(-.4*d));
        }
        float joint=abs(fract(tile.y*2.+.5)-.5);
        outgoingLight*=(1.-min(.91,occlusion))*(.57+.43*smoothstep(.002,.021,joint));
        #include <opaque_fragment>
      `,
      )
    polish(shader)
  }
  const mesh = new T.Mesh(geo, finish)
  mesh.name = 'Gallery step'
  return mesh
}

// Habitat coordinates are independent of the inspection camera and creature
// placement. Gallery meshes are lazy and never enter a standalone portrait.
const fallback = [1.01, 1.03, 0.14]
const dimensions = {
  biped: [1.075, 1.03, 0],
  quadruped: [1.03, 1.03, 0.212],
  floating: [1.03, 1.03, 0.217],
  arachnid: [0.683, 0.847, 0.311],
  amorphous: [0.864, 1.03, 0.24],
  articulated_object: [1.012, 1.03, 0.18],
  flying: [0.94, 1.0, 0.16],
  serpentine: [0.823, 0.948, 0.213],
  'VEG-102': [0.744, 0.947, 0.234],
  'ART-101': [1.01, 1.03, 0.18],
  'REP-110': [0.645, 0.78, 0.26],
  'AQU-105': [0.664, 0.79, 0.24],
  'INS-105': [0.72, 0.92, 0.245],
}
export function habitat(group, paws, rig, family) {
  const [chamber, display, advance] = dimensions[family] ?? dimensions[rig] ?? fallback
  let room = null,
    ground = null,
    unit = 1,
    base = 0
  const projected = paws.map(() => new T.Vector3())
  const local = new T.Vector3(),
    pad = new T.Vector3(),
    turn = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0),
    forward = new T.Vector3(0, 0, 1)
  function enclose(name, maps) {
    if (room === name) return
    room = name
    if (ground) {
      ground.removeFromParent()
      ground.geometry.dispose()
      ground.material.dispose()
      ground = null
    }
    if (room === 'gallery' && paws.length) {
      ground = platform(projected, maps)
      group.add(ground)
    }
  }
  function place(body) {
    if (!room) return
    unit = Math.max(0.001, Math.abs(group.scale.x))
    if (ground) {
      ground.scale.setScalar(1 / unit)
      base = floorHeight(0)
      body.position.y += base / unit
    }
    // A fixed projection per body plan avoids resizing on every breathing
    // cycle. Reduce the display scale only inside a cell. Proportions and
    // the genome remain untouched, including in the turntable and crossing.
    const limit = room === 'hall' ? chamber : display
    body.scale.multiplyScalar(Math.min(1, limit / (body.scale.x * unit)))
    if (room === 'hall') {
      body.position.z = clamp(body.position.z, -0.047, 0.082)
      body.position.x = clamp(body.position.x, -0.114, 0.114)
      body.rotation.y = clamp(body.rotation.y, -0.32, 0.32)
      body.position.z += advance
    } else {
      body.position.x = clamp(body.position.x, -0.175, 0.175)
      body.rotation.y = clamp(body.rotation.y, -0.42, 0.42)
    }
  }
  function plant(body, ankle, contact, lift, dx, dz, yaw, sole) {
    if (!ground) return
    const scale = body.scale.x * unit
    const vertical = body.scale.y * unit
    const c = Math.cos(body.rotation.y),
      s = Math.sin(body.rotation.y)
    const x = body.position.x * unit + scale * (c * contact.x + s * contact.y)
    const z = body.position.z * unit + scale * (c * contact.y - s * contact.x)
    const idx = paws.indexOf(contact)
    projected[idx].set(x, z, vertical * lift + Math.max(0, body.position.y * unit - base))
    // Pitch about the pad, not the ankle. At the nosing, lift the outer
    // toes before the riser. Keep the centre under the original IK anchor.
    const half = 0.113 * scale
    const slope = (ramp(x + half) - ramp(x - half)) / (2 * half)
    const h = ramp(x) + step * smoothstep(x + half, edge - 0.065, edge)
    const angle = Math.atan((slope * scale) / vertical) * (1 - smoothstep(lift, 0.01, 0.111))
    local.set(dx, -0.291, dz)
    pad.copy(local).applyQuaternion(ankle.quaternion)
    ankle.quaternion
      .setFromAxisAngle(up, -body.rotation.y)
      .multiply(turn.setFromAxisAngle(forward, angle))
      .multiply(turn.setFromAxisAngle(up, body.rotation.y + yaw))
    local.applyQuaternion(ankle.quaternion)
    ankle.position.add(pad).sub(local)
    ankle.position.y += (h - base) / vertical
    // Resolve the remaining support error on actual pad and claw vertices.
    // These are below the skin blend, hence entirely rigid on the paw bone.
    let clearance = Infinity
    for (let i = 0; i < sole.length; i += 3) {
      local.fromArray(sole, i).applyQuaternion(ankle.quaternion).add(ankle.position)
      const xx = unit * body.position.x + scale * (c * local.x + s * local.z)
      const gap = base + vertical * (local.y - lift) - floorHeight(xx)
      clearance = Math.min(clearance, gap)
    }
    if (Number.isFinite(clearance)) {
      // The leading toe needs room to cross the riser during swing only.
      // Settle a planted foot even if the whole pad is still below the lip.
      const rise = smoothstep(lift, 0, 0.052)
      ankle.position.y += Math.max(-0.058 * (1 - rise), 0.0015 - clearance) / vertical
    }
  }
  return {
    enclose,
    place,
    plant,
    get room() {
      return room
    },
  }
}
