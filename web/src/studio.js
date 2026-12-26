import * as T from 'three'
import { createCreature } from './creatures.js'
import { noiseMap } from './rift-sky.js'

// A single, hand-drawn celestial compass is shared by the two turntables.
// Its black background vanishes in the additive pass.
function astrolabe() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.fillRect(0, 0, 1024, 1024)
  c.translate(512, 512)
  c.strokeStyle = c.fillStyle = 'white'
  const tau = Math.PI * 2
  function arc(radius, opacity, width = 2, from = 0, to = tau) {
    c.beginPath()
    c.arc(0, 0, radius, from, to)
    c.globalAlpha = opacity
    c.lineWidth = width
    c.stroke()
  }
  function line(x, y, xx, yy, opacity, width = 2) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(xx, yy)
    c.lineWidth = width
    c.globalAlpha = opacity
    c.stroke()
  }
  function glint(r, h, opacity) {
    c.beginPath()
    c.globalAlpha = opacity
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      const d = i % 2 ? h * 0.15 : h
      c.lineTo(r + d * Math.cos(a), d * Math.sin(a))
    }
    c.fill()
  }
  for (const r of [231, 346, 363, 394, 416]) arc(r, r === 363 ? 0.57 : 0.27, r === 363 ? 3 : 2)
  for (let i = 0; i < 240; i++) {
    line(367, 0, i % 5 ? 372 : 384, 0, i % 5 ? 0.28 : 0.65, i % 5 ? 2 : 3)
    c.rotate(tau / 240)
  }
  for (let i = 0; i < 12; i++) {
    c.save()
    c.translate(178, 0)
    arc(168, 0.14)
    c.restore()
    arc(422, 0.72, 3, 0.04, 0.32)
    arc(432, 0.22, 2, 0.04, 0.39)
    line(300, 0, 474, 0, 0.4)
    line(391, 0, 422, 21, 0.58)
    line(391, 0, 422, -21, 0.58)
    line(422, 21, 455, 0, 0.58)
    line(422, -21, 455, 0, 0.58)
    glint(422, i % 3 ? 16 : 27, 0.98)
    glint(475, 6, 0.85)
    c.rotate(tau / 24)
    glint(323, 8, 0.75)
    c.rotate(tau / 24)
  }
  return new T.CanvasTexture(canvas)
}

// A veiled night sky, a faint pool of light below each subject and two
// moving layers of stars. Use projected units so neither aspect nor pixel
// density stretches the haze around the compass.
function firmament(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: `
      varying vec2 uv0;
      void main(){
        gl_Position=vec4(position.xy,1.,1.);
        uv0=position.xy*.5;
      }
    `,
    fragmentShader: `
      varying vec2 uv0;
      uniform sampler2D field;
      uniform float time;
      uniform vec2 extent;
      uniform vec3 amber, azure;

      float sparkle(vec2 p,float rate){
        vec2 g=floor(p);
        vec3 h=fract(g.xyx*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        vec3 rnd=fract((h.xxy+h.yxx)*h.zyx);
        vec2 u=abs(fract(p)-.15-.7*rnd.xy);
        float flare=.68+.32*sin(rnd.z*58.+time*rate);
        float star=.005/(.004+120.*dot(u,u));
        if(rnd.z>.94)star+=.16*exp(-min(u.x,u.y)*99.-max(u.x,u.y)*8.);
        return flare*star*smoothstep(.35,1.,rnd.z);
      }
      void main(){
        vec2 s=uv0*extent;
        vec2 p=vec2(abs(s.x)-.24*extent.x,s.y);
        float d=length(p);
        vec3 tint=mix(amber,azure,smoothstep(-.86,.86,s.x));
        float a=texture2D(field,s*vec2(.13,.21)+vec2(.002*time,.68)).r;
        float b=texture2D(field,s*.43-vec2(.001*time,.12)).r;
        float c=texture2D(field,s*.047+vec2(.71,.004*time)).r;
        float fog=(.23+.82*a)*(.56+.37*b)*(.41+c);
        vec3 color=vec3(.006,.009,.021)+(.017+.014*c)*tint;
        color+=fog*(vec3(.012,.017,.032)+tint*.035);
        color+=tint*(.16+.38*fog)*exp(-d*d*.65);
        color+=tint*(.01+.034*fog)*exp(-abs(d-1.42)*3.);
        vec3 stars=mix(vec3(.58,.8,1.),tint,.56);
        color+=stars*(sparkle(s*3.1,.71)+.31*sparkle(s*5.2+.67,.96));
        // The dais casts a low, soft shadow into the drifting ground fog.
        float y=s.y+1.6;
        float pool=exp(-abs(y)*2.1-.43*p.x*p.x);
        color+=tint*(.042+.23*fog)*pool;
        color*=1.-.91*exp(-.81*p.x*p.x-22.*y*y);
        color*=1.-.72*smoothstep(.29,.64,length(uv0));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -2
  return mesh
}

// A turned profile keeps the bevels, engraved bands and glowing inset on
// one continuous surface. Local coordinates are shared by both plinths.
function plinth(field, tint) {
  const profile = [
    [1.32, -0.24],
    [1.41, -0.233],
    [1.45, -0.21],
    [1.45, -0.19],
    [1.38, -0.16],
    [1.34, -0.14],
    [1.34, -0.094],
    [1.41, -0.087],
    [1.46, -0.064],
    [1.48, -0.042],
    [1.48, -0.02],
    [1.46, -0.008],
    [1.42, 0],
    [1.33, 0],
    [0, 0],
  ]
  const geometry = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    112,
  )
  const material = new T.ShaderMaterial({
    uniforms: { field, tint },
    vertexShader: `
      varying vec3 p,n;
      void main(){
        p=position;
        n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 p,n;
      uniform vec3 tint;
      uniform sampler2D field;
      void main(){
        float grain=texture2D(field,.76*p.xz).r;
        float cloud=texture2D(field,.19*p.xz).r;
        float a=atan(p.x,p.z);
        vec3 N=normalize(n);
        float d=length(p.xz);
        float gleam=pow(abs(dot(N,normalize(vec3(-.57,.47,.63)))),7.);
        float lip=abs(p.y+.045);
        float metal=step(1.40,d);
        vec3 stone=vec3(.029,.031,.042)*(.34+.68*grain+.63*cloud);
        vec3 color=mix(stone,tint*(.085+.4*gleam+.23*abs(N.y)),metal);
        color+=tint*(.1+.5*grain)*exp(-abs(p.y+.205)*159.);
        color+=tint*2.85*exp(-lip*162.);
        color+=tint*.97*smoothstep(.94,.99,cos(a*68.))*exp(-abs(p.y+.119)*62.);
        if(p.y>-.005){
          float rim=exp(-abs(d-1.275)*98.)+exp(-abs(d-1.34)*124.);
          color+=tint*(.75*rim+.13*exp(-abs(d-1.31)*8.));
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return new T.Mesh(geometry, material)
}

export function createStudio() {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  const time = { value: 0 },
    extent = { value: new T.Vector2() }
  let seed = 341
  const field = { value: noiseMap(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) }
  const amber = { value: new T.Color(0xffa758) },
    azure = { value: new T.Color(0x54c8ff) }
  const sky = firmament({ field, time, extent, amber, azure })
  const compass = astrolabe()
  const stages = [amber, azure].map((tint) => {
    const base = plinth(field, tint)
    const dial = new T.Mesh(
      new T.PlaneGeometry(4.32, 4.32),
      new T.MeshBasicMaterial({
        map: compass,
        color: tint.value,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    dial.renderOrder = -1
    scene.add(base, dial)
    return { base, dial }
  })
  // Both subjects receive exactly the same key, backlight and fill.
  scene.add(sky, new T.HemisphereLight(0xffeeec, 0x829ad3, 1.08))
  function light(color, intensity, x, y, z) {
    const l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z)
    scene.add(l)
  }
  light(0xffdda8, 3.28, -0.85, 1.16, 0.83)
  light(0x7ad4ff, 4.71, 0.56, 0.67, -0.85)
  light(0xd7e9ff, 0.84, 0.83, 0.16, 1.06)

  let aspect = 1,
    scale = 1,
    footprint = 1,
    yaw = 0
  const tilt = 0.16,
    centre = 1.36
  function resize(ratio) {
    aspect = ratio
    // Enlarge the orthographic frame for both subjects at once. This
    // preserves real size differences even for a 75% versus a 150% pair.
    const height = Math.max(5.62, 8.82 / aspect),
      width = height * aspect
    extent.value.set(width, height)
    camera.left = (-width * scale) / 2
    camera.right = -camera.left
    camera.top = (height * scale) / 2
    camera.bottom = -camera.top
    camera.position.set(0, centre * scale + 12 * Math.sin(tilt), 12 * Math.cos(tilt))
    camera.rotation.x = -tilt
    camera.updateProjectionMatrix()
    stages.forEach(({ base, dial, actor }, i) => {
      const x = (i ? 0.24 : -0.24) * width * scale
      base.position.x = x
      base.scale.set(footprint, scale, footprint)
      dial.scale.setScalar(scale)
      dial.rotation.x = -tilt
      dial.position.set(x, (centre - 4 * Math.sin(tilt)) * scale, -4 * Math.cos(tilt) * scale)
      if (actor) actor.group.position.x = x
    })
  }
  function rotate(radians) {
    yaw += radians
    for (const { actor } of stages) if (actor) actor.group.rotation.y = yaw
  }
  function set(entities) {
    scale = footprint = 1
    stages.forEach((stage, i) => {
      const e = entities[i]
      const key = e && JSON.stringify([String(e.genome.seed), e.genome.rig, e.anatomy, e.echo_of])
      stage.behavior = e?.behavior
      if (e) {
        const size = T.MathUtils.clamp((e.anatomy?.scale_percent ?? 100) / 100, 0.75, 1.5)
        // Accommodate spread legs and coiled tails through a complete turn.
        const span = e.genome.rig === 'arachnid' ? 1.33 : e.genome.rig === 'serpentine' ? 1.1 : 1
        scale = Math.max(scale, size)
        footprint = Math.max(footprint, size * span)
      }
      if (key === stage.key) return
      stage.actor?.dispose()
      stage.key = key
      stage.actor = null
      if (!e) return
      const actor = createCreature(
        e.genome.rig,
        Number(BigInt(e.genome.seed) % 4294967296n),
        e.anatomy,
        e.genome.family,
      )
      if (e.echo_of) actor.resonance.value = 0.29
      stage.actor = actor
      actor.group.rotation.y = yaw
      scene.add(actor.group)
    })
    resize(aspect)
  }
  function update(t, dt) {
    time.value = t
    stages.forEach(({ actor, behavior, dial }, i) => {
      actor?.update(t, dt, behavior)
      dial.rotation.z = (i ? -1 : 1) * 0.025 * t
    })
  }
  function dispose() {
    for (const { actor } of stages) actor?.dispose()
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    field.value.dispose()
    compass.dispose()
    scene.clear()
  }
  resize(aspect)
  return { scene, camera, set, resize, update, rotate, dispose }
}
