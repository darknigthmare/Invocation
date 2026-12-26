import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { marble } from './hall-art.js'

// Small lights are baked per vertex. A single stone shader adds the moving
// contact light and view-dependent, broken reflections to all of the masonry.
export function surfaces(scene, rand, time, magic) {
  const sources = [],
    solid = new Map(),
    luminous = []
  function light(x, y, z, color, intensity, reach) {
    sources.push({ x, y, z, tint: new T.Color(color).multiplyScalar(intensity), reach2: reach * reach })
  }
  function put(g, color, x, y, z, rotation = null, strength = 1, glow = false) {
    const tint = new T.Color(color).multiplyScalar(strength)
    if (rotation) g.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2])
    g.translate(x, y, z)
    const p = g.attributes.position
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    for (let i = 0; i < p.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
    g.setAttribute('color', colors)
    if (glow) luminous.push(g)
    else {
      // Batch nearby objects together, preserving visibility culling when
      // facing a wall or a shelf instead of drawing the whole building.
      const cell = [x, y, z].map((v) => Math.floor(v / 3.5)).join(',')
      if (!solid.has(cell)) solid.set(cell, [])
      solid.get(cell).push(g)
    }
    return g
  }
  function finish() {
    function bake(list) {
      for (const g of list) {
        if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      }
      const merged = mergeGeometries(list)
      list.length = 0
      return merged
    }
    function litGeometry(list) {
      const geo = bake(list)
      const { position, normal, uv, color } = geo.attributes
      const lighting = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
      const n = new T.Vector3(),
        p = new T.Vector3(),
        irradiance = new T.Color()
      for (let i = 0; i < position.count; i++) {
        n.fromBufferAttribute(normal, i)
        p.fromBufferAttribute(position, i)
        const { x, y, z } = p
        if (Math.abs(n.y) > 0.62) uv.setXY(i, x, z)
        else if (Math.abs(n.x) > 0.65) uv.setXY(i, z, y)
        else uv.setXY(i, x, y)
        const sky = (0.42 + 0.28 * n.y + 0.18 * n.z) * (0.8 + 0.2 * Math.min(y, 1))
        irradiance.setRGB(sky * 0.32, sky * 0.48, sky * 0.7)
        for (const s of sources) {
          const dx = s.x - x,
            dy = s.y - y,
            dz = s.z - z
          const d2 = dx * dx + dy * dy + dz * dz
          if (d2 >= s.reach2) continue
          const lambert = Math.max(0, (dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(d2 + 0.0001))
          const f = ((0.12 + lambert) * (1 - d2 / s.reach2) ** 2) / (d2 + 0.24)
          irradiance.r += s.tint.r * f
          irradiance.g += s.tint.g * f
          irradiance.b += s.tint.b * f
        }
        lighting.setXYZ(i, irradiance.r, irradiance.g, irradiance.b)
      }
      geo.setAttribute('irradiance', lighting)
      geo.setAttribute('tint', color)
      geo.deleteAttribute('color')
      return geo
    }
    const m = new T.ShaderMaterial({
      uniforms: { stone: { value: marble(rand) }, time, magic },
      vertexShader: `
        attribute vec3 irradiance;
        attribute vec3 tint;
        varying vec3 pos, norm, light, base;
        varying vec2 tex;
        void main(){
          pos=position; norm=normal; tex=uv*.58;
          light=irradiance; base=tint;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 pos, norm, light, base;
        varying vec2 tex;
        uniform sampler2D stone;
        uniform float time, magic;
        float gloss(vec3 spot, vec3 normal, vec3 eye) {
          vec3 ray = spot-pos;
          vec3 h = normalize(normalize(ray)+eye);
          float spec = max(0.,dot(normal,h));
          return pow(spec,32.)/(1.+.13*dot(ray,ray));
        }
        void main(){
          vec3 eye=normalize(cameraPosition-pos);
          float dist=length(cameraPosition-pos);
          vec3 grain=texture2D(stone,tex).rgb;
          vec2 ripple=grain.rg-.50;
          vec3 normal=normalize(norm+vec3(ripple.x, ripple.y, ripple.y)*.36);
          vec3 moonlight=vec3(.17,.55,.80);
          vec3 firelight=vec3(1.,.44,.14);
          vec3 magiclight=vec3(1.,.055,.009);
          float flicker=.96+.025*sin(4.5*time)+.015*cos(13.*time);
          vec3 radiant=light*vec3(.68*flicker,.49+flicker*.24,.89);
          vec3 center=pos-vec3(0.,1.15,0.);
          float flame=magic*7.0/(.48+dot(center,center));
          radiant+=magiclight*flame;
          vec3 albedo=base*(.11+grain.b*1.17);
          vec3 finalColor=radiant*albedo;
          vec3 left=vec3(sign(pos.x),1.,1.);
          vec3 spec=moonlight*gloss(vec3(0.,4.1,-6.),normal,eye)*2.1;
          spec+=firelight*(gloss(left*vec3(2.35,1.25,-2.25),normal,eye)
                          +gloss(left*vec3(3.35,2.1,-5.1),normal,eye)
                          +gloss(left*vec3(6.7,1.85,sign(pos.z)*3.),normal,eye));
          spec+=magiclight*gloss(vec3(0.,.9,0.),normal,eye)*(.25+magic);
          finalColor+=spec*grain.b*grain.b*(.36+albedo*1.23);
          float mist=(1.-exp(-.00175*dist*dist));
          gl_FragColor=vec4(mix(finalColor,vec3(.016,.040,.060),mist),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    for (const list of solid.values()) scene.add(new T.Mesh(litGeometry(list), m))
    scene.add(new T.Mesh(bake(luminous), new T.MeshBasicMaterial({ vertexColors: true })))
  }
  return { light, put, finish }
}

// Camera-facing candle haloes, flame cores, soft light shafts and air motes.
// One draw for the whole additive pass, including animation.
export function atmospherics(scene, map, rand, time, magic) {
  const p = [],
    sizes = [],
    colors = [],
    modes = [],
    indices = [],
    uv = []
  function billboard(x, y, z, width, height, color, brightness, mode = 0) {
    const c = new T.Color(color).multiplyScalar(brightness)
    const start = p.length / 3,
      phase = rand() * 6.28
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      p.push(x, y, z)
      sizes.push(width, height)
      colors.push(c.r, c.g, c.b)
      modes.push(mode, phase)
      uv.push(u, v)
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [name, arr, k] of [
      ['position', p, 3],
      ['size', sizes, 2],
      ['tint', colors, 3],
      ['mode', modes, 2],
      ['uv', uv, 2],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(arr, k))
    }
    geo.setIndex(indices)
    const material = new T.ShaderMaterial({
      uniforms: { mask: { value: map }, time, magic },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        uniform float time, magic;
        attribute vec2 size, mode;
        attribute vec3 tint;
        varying vec2 tex;
        varying vec3 shade;
        void main() {
          float phase=mode.y;
          vec3 p=position;
          float power=1.;
          vec2 s=size;
          if(mode.x==1.){
            float flicker=sin(time*7.+phase)+.6*sin(time*13.-phase);
            s.y*=1.+.11*flicker;
            power+=.12*flicker;
          }
          if(mode.x==2.){
            p.y=mod(p.y+time*(.05+.025*phase),5.);
            p.x+=.17*sin(time*.45+phase*6.)+sin(.7*p.y);
            p.z+=.19*cos(time*.67-phase);
            power=(.60+.40*sin(phase*3.+time))*(1.-smoothstep(3.,5.,p.y));
          }
          if(mode.x==3.){
            float age=fract(position.y+time*(.45+.075*phase));
            p.y=age*(1.9+magic*1.8);
            float a=age*.8+time*.4;
            p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
            p.xz*=1.-age*.5;
            power=(.32+magic)*sin(3.14159*age);
          }
          vec4 view=modelViewMatrix*vec4(p,1.);
          view.xy+=(uv-.5)*s;
          gl_Position=projectionMatrix*view;
          tex=uv; shade=tint*power;
        }`,
      fragmentShader: `
        uniform sampler2D mask;
        varying vec2 tex;
        varying vec3 shade;
        void main(){
          gl_FragColor=vec4(shade,texture2D(mask,tex).a);
        }`,
    })
    const sprites = new T.Mesh(geo, material)
    sprites.frustumCulled = false
    sprites.renderOrder = 5
    scene.add(sprites)
  }
  return { billboard, finish }
}

// Crossed, soft-edged shafts of moonlight in dusty air. Fade the sheets when
// viewed edge on, or when the player approaches them.
export function lightShafts(scene) {
  const geo = new T.BufferGeometry(),
    p = [],
    uv = [],
    indices = []
  for (const [x, w, h] of [
    [-1.11, 0.16, 0.1],
    [-0.71, 0.32, 0],
    [-0.39, 0.082, -0.4],
    [0.4, 0.15, 0.38],
    [0.94, 0.37, -0.3],
    [1.21, 0.12, 0.02],
  ]) {
    for (const orientation of [0, 1.14]) {
      const i = p.length / 3,
        a = w * Math.cos(orientation),
        b = w * Math.sin(orientation)
      for (const s of [-1, 1]) {
        p.push(x + s * a, 4.32 + h, -5.51 + s * b, x + 2.64 + s * 2 * a, -0.14, -1.47 + s * 2 * b)
      }
      uv.push(0, 0, 0, 1, 1, 0, 1, 1)
      indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const material = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 tex;
      varying vec3 eye,n;
      void main(){
        tex=uv; eye=cameraPosition-position; n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying vec3 eye,n;
      void main(){
        float alpha=abs(dot(n,normalize(eye)))*smoothstep(.42,1.85,length(eye));
        alpha*=smoothstep(0.,.11,tex.y)*(1.-smoothstep(.12,1.,tex.y));
        alpha*=1.-smoothstep(0.,.5,abs(tex.x-.5));
        gl_FragColor=vec4(.34,.74,1.,alpha*.16);
      }`,
  })
  material.forceSinglePass = true
  scene.add(new T.Mesh(geo, material))
}
