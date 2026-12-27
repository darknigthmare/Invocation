import * as T from 'three'
import { casting } from './metalwork.js'
import { positions } from './belfry-bronze.js'
import { distantRoofs } from './spires.js'
import { polish } from './polish.js'

// An eclipse seen through the missing rear wall. The corona and the wisps
// are resolved in sky space and stay behind the moving foreground smoke.
export function eclipse(scene, time) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(126, 91),
    new T.ShaderMaterial({
      uniforms: { time },
      depthWrite: false,
      vertexShader: `
      varying vec2 coord;
      void main() {
        coord = position.xy / 7.28;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      uniform float time;
      varying vec2 coord;
      float hash(vec2 p) {
        vec3 q = fract(vec3(p.xyx)*vec3(.11369,.13787,.11311));
        q += dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      float ridges(vec2 p) {
        float a=.56,s=0.;
        for(int i=0;i<5;i++){
          s+=a*noise(p);
          p=mat2(1.71,1.18,-1.18,1.71)*p+13.71;
          a*=.5;
        }
        return s;
      }
      float stars(vec2 p) {
        float id=hash(floor(p));
        vec2 q=fract(p)-.5;
        float falloff = exp(-dot(q,q)*127.);
        return smoothstep(.948,.999,id)*falloff*(1.+.41*sin(time+129.*id));
      }
      void main(){
        vec2 q=coord;
        float radial=length(q);
        vec2 n=q/max(radial,.001);
        float lane=abs(q.y-.176*q.x+.52);
        float curl=ridges(q*1.6+time*.009);
        float cirrus=ridges(vec2(.95,1.6)*q+2.6*curl+vec2(.018*time,0.));
        float mist=ridges(q*vec2(.54,2.1)+cirrus+.26*curl);
        vec3 gas=mix(vec3(.006,.013,.043),vec3(.073,.159,.39),smoothstep(.2,.82,cirrus));
        gas+=vec3(.12,.22,.33)*pow(max(0.,mist+cirrus-.42),3.);
        gas+=vec3(.48,.162,.062)*exp(-1.32*lane)*(.35+mist*mist);
        gas+=vec3(.30,.58,.87)*exp(-abs(q.y+1.86)*1.6)*(1.-.4*curl);
        gas+=vec3(1.4,1.79,2.4)*(stars(q*28.)+.84*stars(q*53.))*(1.-mist*.92);
        float edge=abs(radial-1.);
        float rays=noise(n*73.+time*.13)+.52*noise(n*160.-.32*time);
        float orbit = ridges(n*5.2 +.16*q + .028*time);
        float filament=.043*orbit*orbit*(.5+rays);
        float ray=exp(-edge/(.084+filament*4.))*(.2+.49*rays+.44*orbit);
        gas+=vec3(.76,.19,.075)*ray*1.6;
        gas=mix(vec3(.012,.008,.031)+.069*gas,gas,smoothstep(.991,1.002,radial));
        gas+=vec3(2.4,1.39,.53)*exp(-edge*56.)*(.54+orbit+rays*.12);
        gas+=vec3(4.,2.,1.4)*exp(-abs(radial-1.026-filament*.43)*161.)*orbit;
        float streak=abs(q.y-.176*q.x+.52+.013*(curl-.4));
        gas+=vec3(1.22,.42,.19)*exp(-streak*14.)*(.04+pow(curl,3.));
        gas*=mix(1.,.51,smoothstep(1.16,2.4,radial));
      gl_FragColor=vec4(gas,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  mesh.position.set(0, 8.31, -34)
  mesh.renderOrder = -300
  scene.add(mesh)
}

export function marbleStage(scene, stone, metal, gilt) {
  // The engraved joints follow the world coordinates. Thin metallic
  // runnels catch the reflections of the hanging lanterns.
  const floor = stone.clone()
  floor.roughness = 0.91
  floor.metalness = 0.53
  floor.color.set(0xa6c0ed)
  floor.onBeforeCompile = (shader) => {
    polish(shader)
    shader.vertexShader =
      'varying vec2 tile;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n tile=(modelMatrix*vec4(transformed,1.)).xz;',
      )
    shader.fragmentShader = 'varying vec2 tile;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 uvFloor=tile*vec2(.28,.29);
      vec3 base=texture2D(map,uvFloor).rgb;
      float az=atan(tile.x,tile.y);
      float rad=length(tile);
      float petals=abs(cos(az*8.));
      float radial=abs(fract(rad*1.49-.12)-.5);
      float route=abs(sin(16.*az))*rad*.11;
      float bird=abs(rad-1.65-.45*petals);
      float fillet=min(bird,min(abs(bird-.03),min(abs(rad-1.05),abs(rad-2.19))));
      float mortise=min(radial,route);
      vec3 paint=mix(vec3(.022,.038,.06),base+vec3(.008,.025,.031),smoothstep(.0,.83,petals));
      diffuseColor.rgb*=mix(vec3(.36,.149,.046),paint*(.87+.37*sin(61.*rad)*base),smoothstep(.001,.012,fillet));
      diffuseColor.rgb*=.14+.86*smoothstep(.002,.016,mortise);
    `,
    )
  }
  floor.customProgramCacheKey = () => 'Bell marble'
  const paving = new T.Mesh(new T.CircleGeometry(7.5, 128), floor)
  paving.rotation.x = -Math.PI * 0.5
  paving.receiveShadow = true
  scene.add(paving)
  const plinth = stone.clone()
  plinth.color.set(0x7d8ca8)
  plinth.roughness = 1.18
  plinth.metalness = 0.29
  plinth.onBeforeCompile = polish
  const { put, finish } = casting(scene, {
    thread: () => new T.TorusGeometry(1, 0.0055, 6, 128),
    slab: () => new T.CylinderGeometry(0.5, 0.506, 1, 80),
  })
  put('slab', stone, 0, -0.191, 0, 15, 0.37, 15)
  put('slab', plinth, 0, 0.052, 0.25, 3.13, 0.098, 3.13)
  for (const [d, h, m] of [
    [1.576, 0.087, metal],
    [1.637, 0.012, gilt],
    [2.46, 0.014, gilt],
    [2.51, 0.013, metal],
    [3.91, 0.013, gilt],
  ]) {
    put('thread', m, 0, h, 0.25, d, d, d, Math.PI * 0.5)
  }
  for (let i = 0; i < 48; i++) {
    const a = (2 * Math.PI * i) / 48,
      x = Math.sin(a),
      z = Math.cos(a)
    put('box', gilt, 1.815 * x, 0.012, 1.815 * z + 0.25, 0.023, 0.014, i % 3 ? 0.18 : 0.3, 0, a)
    if (i % 3 === 0) put('pin', metal, 2.22 * x, 0.013, 2.22 * z + 0.25, 0.16, 0.09, 0.28, 0, a)
  }
  finish()
}

export function spandrels(scene, { stone, brass, gilt, dark }, random, time, glow) {
  const { sin, cos, PI } = Math
  const halo = new T.MeshBasicMaterial({ color: new T.Color(3.21, 1.392, 0.426) })
  const beam = new T.MeshStandardMaterial({ color: 0x352a2e, metalness: 0.18, roughness: 0.48 })
  const { put, finish } = casting(scene, {
    staple: () => new T.TorusGeometry(1, 0.17, 5, 12),
    arch: () => new T.TorusGeometry(1, 0.037, 8, 56, PI),
    wire: () => new T.TorusGeometry(1, 0.0042, 5, 96),
    sprig: () => new T.ConeGeometry(0.5, 1, 7),
    ball: () => new T.SphereGeometry(0.5, 10, 6),
  })
  const tips = []
  // A deep east gallery. The tallest openings face the broken apse.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = s * (2.076 + 3.89 * j)
      for (let k = 0; k < 8; k++) {
        const y = k * 1.073 + 0.45
        put('box', stone, x, y, -3.04, 0.691, 1.06, 1.17)
        if (k % 2 === 0) put('box', brass, x, y + 0.51, -3.04, 0.754, 0.071, 1.255)
      }
      put('rib', stone, x, -1.85, -3.04, 1.56, 4.92, 1.62)
      put('rib', stone, x, 3.83, -2.496, 0.432, 6.99, 0.436)
      for (const d of [-1, 1]) {
        put('rib', brass, x + 0.211 * d, 3.89, -2.439, 0.092, 6.83, 0.123)
        put('box', dark, x + 0.272 * d, 3.93, -2.491, 0.095, 6.96, 0.14)
      }
      for (const y of [0.12, 0.21, 0.56, 0.67, 1.21, 1.29, 4.32, 4.45, 4.55, 5.13]) {
        const v = y < 0.68 || y > 4.4
        put('rib', y < 1 || y > 4.23 ? brass : stone, x, y, -2.49, v ? 0.76 : 0.6, 0.077, v ? 0.79 : 0.65)
      }
      put('baluster', stone, x, 0.42, -2.49, 0.999, 1.2, 0.989)
      put('pin', gilt, x, 4.93, -2.204, 0.25, 0.578, 0.236)
      for (const [w, y, h] of [
        [0.978, 4.52, 0.184],
        [1.121, 4.66, 0.102],
        [1.197, 4.773, 0.121],
        [1.257, 4.865, 0.044],
        [1.194, 5.97, 2.176],
      ]) {
        put('box', h < 0.112 ? brass : stone, x, y, -2.875, w, h, 1.25)
      }
      put('pin', gilt, x, 5.24, -2.22, 0.264, 0.549, 0.113)
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (4.025 + i * 3.89)
      put('arch', stone, x, 3.28, -2.895, 1.927, 3, 11)
      put('arch', brass, x, 3.24, -2.528, 1.735, 2.79, 4)
      for (const d of [-1, 1]) put('arch', stone, x + 0.807 * d, 3.32, -2.71, 0.886, 1.67, 4.8)
      put('rib', stone, x, 1.825, -2.708, 0.147, 3.073, 0.161)
      put('baluster', brass, x, 2.997, -2.7, 0.295, 0.464, 0.32)
      put('rib', brass, x, 3.289, -2.71, 0.264, 0.179, 0.245)
      put('rib', brass, x, 1.817, -2.621, 0.033, 2.971, 0.042)
      for (const [w, h] of [
        [0.45, 4.93],
        [0.347, 4.93],
        [0.61, 4.93],
      ])
        put('circ', gilt, x, h, -2.468, w, w, w)
    }
    put('box', stone, 5.71 * s, 0.255, -3.47, 11.42, 0.137, 0.61)
    for (let j = 1; j <= 23; j++)
      put('baluster', stone, s * (0.42 * j + 0.35), -0.026, -3.47, 0.378, 0.595, 0.378)
    // Tiered bronze candelabra.
    for (let i = 0; i < 4; i++) {
      const x = s * [1.453, 3.56, 4.75, 6.13][i],
        z = i === 0 ? -2.13 : -0.94
      const h = [0.68, 1.52, 1.03, 1.35][i]
      put('baluster', brass, x, h / 2, z, 0.49, h, 0.48)
      for (const t of [0.1, 0.176, 0.9, 0.946]) put('rib', gilt, x, t * h, z, 0.373, 0.027, 0.378)
      for (let j = 0; j < 5; j++) {
        const d = (j - 2) * 0.124
        const n = 0.185 + random() * 0.235
        put('rib', brass, x + d, h - 0.012, z, 0.116, 0.093, 0.132)
        put('rib', beam, x + d, h + n * 0.5, z, 0.084, n, 0.084)
        tips.push(x + d, h + n + 0.049, z + 0.038)
        put('pin', halo, x + d, h + n + 0.049, z, 0.049, 0.169, 0.049)
      }
      put('box', gilt, x, h - 0.061, z, 0.724, 0.045, 0.099)
    }
  }
  // Three yokes attach to the same massive oak frame. The chain links
  // alternate on two planes, including the ones beyond the portrait crop.
  for (const [x, y, z] of positions) {
    put('box', beam, x, 6.746, z, 2.69, 0.41, 0.284)
    for (const s of [-1, 1]) {
      const dx = x + s * 0.41
      put('pin', brass, dx, y + 0.141, z, 0.225, 0.409, 0.214)
      const n = Math.ceil((6.54 - y - 0.186) / 0.174)
      const pitch = (6.55 - y - 0.17) / n
      for (let j = 0; j < n; j++)
        put('staple', brass, dx, y + 0.204 + j * pitch, z, 0.069, 0.112, 0.098, 0, j % 2 ? 0.13 : 1.55)
      put('staple', gilt, dx, y + 0.035, z, 0.146, 0.146, 0.139, 0, PI / 2 - 0.23)
      put('box', brass, dx, 6.72, z, 0.25, 0.51, 0.356)
      put('pin', gilt, dx, 6.71, z + 0.181, 0.14, 0.175, 0.1)
      if (!x) continue
      const angle = Math.atan2(0.89 * s, 2.6)
      put('rib', brass, dx + 0.446 * s, y + 1.336, z - 0.127, 0.023, 2.89, 0.023, 0, 0, -angle)
    }
  }
  const specks = new T.BufferGeometry()
  specks.setAttribute('position', new T.Float32BufferAttribute(tips, 3))
  scene.add(
    new T.Points(
      specks,
      new T.PointsMaterial({
        map: glow,
        transparent: true,
        opacity: 0.57,
        size: 1.75,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: 0xff9439,
      }),
    ),
  )
  const shadows = distantRoofs(76, { time, luna: { value: new T.Vector3(-0.84, 0.52, 0.39).normalize() } })
  const placement = new T.Object3D()
  for (let i = 0; i < 76; i++) {
    const s = i % 2 ? 1 : -1,
      z = -8 - random() * 21,
      x = (2.92 + random() * 14) * s
    const h = 7.21 + random() * 0.71 + (1 + Math.min(4, 0.59 * Math.abs(x))) * random() ** 3.8
    const w = 0.872 + random() * 0.987
    placement.position.set(x, -9, z)
    placement.scale.set(w, h, w)
    placement.rotation.y = random()
    placement.updateMatrix()
    shadows.setMatrixAt(i, placement.matrix)
  }
  scene.add(shadows)
  // A broken planetarium concentric with the eclipse.
  for (const r of [2.335, 2.378, 2.598]) put('wire', r < 2.34 ? gilt : brass, 0, 3.734, -6.184, r, r, r, 0.03)
  for (let j = 0; j < 48; j++) {
    const a = (PI * j) / 24,
      r = 2.49
    put('box', gilt, r * sin(a), 3.734 + r * cos(a), -6.15, 0.016, j % 4 ? 0.086 : 0.314, 0.04, 0, 0, -a)
    if (!(j % 4)) put('pin', halo, r * sin(a), 3.734 + r * cos(a), -6.14, 0.097, 0.21, 0.076, 0, 0, -a)
  }
  finish()
}
