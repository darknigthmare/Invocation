import * as T from 'three'

const { PI, sin, cos } = Math
const tau = 2 * PI

// A continuous sky around the wing. Local directions are independent of
// the keeper's position, unlike the ridge lines, spires and water below.
export function highLake(scene, rand) {
  const size = 256
  const field = new T.DataTexture(
    Uint8Array.from({ length: size * size }, () => rand() * 255),
    size,
    size,
    T.RedFormat,
  )
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = field.minFilter = T.LinearFilter
  field.needsUpdate = true
  const uniforms = {
    field: { value: field },
    time: { value: 0 },
    luna: { value: new T.Vector3(-0.442, 0.255, -0.901).normalize() },
  }
  const turbulence = `
   uniform sampler2D field;
   uniform float time;
   uniform vec3 luna;
   float n(vec2 p){
     vec2 v=floor(p),f=fract(p);
     return texture2D(field,(v+f*f*(3.-2.*f)+.5)/256.).r;
   }
   mat2 spin=mat2(.81,.58643,-.58643,.81);
   float cloud(vec2 p) {
     float a=n(p);
     p=spin*p*2.08;
     float b=n(p);
     p=spin*p*2.03;
     float c=n(p);
     p=spin*p*2.11;
     return .451*a+.297*b+.17*c+.082*n(p);
   }`
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 32, 14),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=(projectionMatrix*viewMatrix*vec4(position,0.)).xyww;
    }`,
      fragmentShader: `
    varying vec3 ray;
    ${turbulence}
    void main(){
      vec3 d=normalize(ray);
      vec2 uv=d.xz/(max(d.y,0.)+.21);
      vec3 tint=mix(vec3(.021,.164,.251),vec3(.039,.083,.32),.5+.5*d.x);
      float horizon=exp(-abs(d.y)*4.37);
      float belt=exp(-abs(d.y-.416+.126*d.z-.19*d.x)*5.);
      vec3 color=mix(vec3(.002,.003,.021),tint,horizon);
      float atlas=cloud(uv*1.72+vec2(time*.013,0.));
      float vapor=cloud(uv*2.04+atlas*1.89+vec2(0.,time*.021));
      float curtain=pow(.51+.49*sin(11.9*uv.x+2.55*uv.y+atlas*19.7),1.04);
      color+=mix(vec3(.195,.037,.29),vec3(.02,.297,.337),smoothstep(.2,.72,atlas))*belt*
          (.37+.6*curtain)*smoothstep(.298,.747,vapor);
      // The disc is projected on a tangent plane, preserving its round edge.
      vec3 right=normalize(cross(luna,vec3(0.,1.,0.)));
      vec3 up=cross(right,luna);
      vec2 disk=vec2(dot(d,right),dot(d,up))/.088;
      float r=dot(d,luna)>0.?length(disk):24.;
      color+=vec3(.081,.28,.451)*exp(-abs(r-.95)*.796);
      if(r<1.008) {
         vec3 m=vec3(disk,sqrt(max(0.,1.-r*r)));
         float rock=cloud(disk*3.23+19.57)*.7+cloud(disk*21.18)*.3;
         float ash=.54+.29*rock+.14*smoothstep(.35,.47,rock);
         float light=smoothstep(-.125,.05,dot(m,normalize(vec3(.77,.68,.097))));
         color=mix(vec3(.034,.12,.17)*ash,
            vec3(1.35,2.4,2.61)*ash,light);
         color+=vec3(.211,.621,.717)*pow(r,12.);
      }
      float mist=smoothstep(.469,.727,vapor)*.55*smoothstep(-.02,.16,d.y);
      color=mix(color,vec3(.019,.052,.098)+vec3(.093,.1,.132)*horizon,mist);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  sky.renderOrder = -20
  sky.frustumCulled = false
  scene.add(sky)
  const points = [],
    lum = []
  for (let i = 0; i < 2350; i++) {
    const a = rand() * tau,
      y = 0.16 + 0.84 * rand(),
      r = Math.sqrt(1 - y * y)
    const p = new T.Vector3(r * cos(a), y, r * sin(a))
    if (p.distanceTo(uniforms.luna.value) < 0.104) continue
    points.push(...p.toArray())
    lum.push(0.32 + 0.468 * rand() + 2.1 * rand() ** 10)
  }
  const stars = new T.BufferGeometry()
  stars.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  stars.setAttribute('light', new T.Float32BufferAttribute(lum, 1))
  const starlight = new T.Points(
    stars,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `
    attribute float light;
    varying float energy;
    uniform float time;
    void main(){
      energy=light*(.81+.19*sin(position.x*126.+light*time));
      gl_Position=(projectionMatrix*viewMatrix*vec4(position,0.)).xyww;
      gl_PointSize=1.04+light*1.15;
    }`,
      fragmentShader: `
    varying float energy;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.59,.85,1.,smoothstep(0.,.48,.5-r)*energy);
    }`,
    }),
  )
  starlight.frustumCulled = false
  scene.add(starlight)
  const sea = new T.Mesh(
    new T.PlaneGeometry(200, 200).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
    varying vec3 water;
    void main(){
      water=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(water,1.);
    }`,
      fragmentShader: `
      varying vec3 water;
      ${turbulence}
      void main(){
        vec3 eye=normalize(cameraPosition-water);
        vec2 uv=water.xz*vec2(.34,2.71)+vec2(.094,-.33)*time;
        float ripples=cloud(uv)+.23*n(uv*6.+time*.31);
        vec3 normal=normalize(vec3(.174*(n(uv)-.5),1.,(ripples-.62)*.83));
        vec3 ref=reflect(-eye,normal);
        float highlight=pow(max(0.,dot(luna,ref)),126.);
        float foam=cloud(water.xz*.17+time*.033);
        vec3 tint=vec3(.007,.031,.07)+vec3(.004,.098,.127)*foam*ripples;
        tint+=vec3(.16,.51,.73)*highlight;
        float haze=smoothstep(12.,56.,distance(cameraPosition,water));
        gl_FragColor=vec4(mix(tint,vec3(.045,.127,.21),haze),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  sea.position.y = -8.8
  scene.add(sea)
  ridges(scene, rand)
  town(scene, rand)
  return {
    sun: uniforms.luna.value,
    update(t) {
      uniforms.time.value = t
    },
    dispose() {
      field.dispose()
    },
  }
}

function ridges(scene, rand) {
  const positions = [],
    colors = [],
    indices = []
  const count = 436,
    bands = 7
  const tint = new T.Color()
  for (let k = 0; k < 3; k++) {
    const radius = 60 - 11.21 * k
    const base = positions.length / 3
    let rough = 0
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      rough = rough * 0.6 + (rand() - 0.5) * 2.1
      const peak = 1 - Math.abs(sin(a * 8 - k * 2.34))
      const cliff =
        6.7 + 8.64 * peak + 1.79 * sin(a * 23.4 + k * 7.7) + rough + 0.88 * cos(a * 36 + 6 * k) - k * 4.04
      for (let j = 0; j <= bands; j++) {
        const f = j / bands
        const r = radius - 7.75 * f + rand() * 0.83
        const y = cliff - (cliff + 12) * f + rand() * 0.85
        positions.push(r * cos(a), y, r * sin(a))
        const b = rand()
        tint.setHex([0x47638b, 0x243b62, 0x162849][k]).multiplyScalar(0.69 + b * 0.43)
        const bright = Math.max(0, cos(a + 1.44)) * Math.max(0, 1 - f * 4) * Math.max(0, y - 7) * 0.127
        tint.r += 0.15 * bright
        tint.g += 0.23 * bright
        tint.b += 0.206 * bright
        colors.push(...tint.toArray())
        if (j < bands) {
          const u = base + i * (bands + 1) + j,
            v = base + ((i + 1) % count) * (bands + 1) + j
          indices.push(u, v, u + 1, v, v + 1, u + 1)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })))
}

function town(scene, rand) {
  const dummy = new T.Object3D()
  const color = new T.Color()
  const solids = new T.MeshBasicMaterial()
  const batches = [
    new T.InstancedMesh(new T.CylinderGeometry(0.442, 0.5, 1, 8), solids, 600),
    new T.InstancedMesh(new T.ConeGeometry(0.5, 1, 8), solids, 240),
    new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial({ color: new T.Color(1.53, 0.81, 0.266) }),
      2600,
    ),
  ]
  const counts = [0, 0, 0]
  function add(i, tint, x, y, z, w, h, d, turn = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.y = turn
    dummy.updateMatrix()
    batches[i].setMatrixAt(counts[i], dummy.matrix)
    batches[i].setColorAt(counts[i]++, color.setHex(tint))
  }
  for (let i = 0; i < 155; i++) {
    const a = (i * tau) / 155 + rand() * 0.15
    const s = sin(a),
      c = cos(a),
      r = 25.27 + rand() * 12
    const x = r * s,
      z = r * c
    const h = 4.2 + rand() ** 3 * 9 + 0.93 * sin(a * 9),
      w = 0.77 + rand() * 2.15
    const stone = rand() < 0.52 ? 0x101931 : 0x172842
    add(0, stone, x, -9 + h * 0.5, z, w, h, w)
    add(0, 0x263954, x, h - 9, z, w * 1.09, w * 0.18, w * 1.09)
    add(1, 0x132339, x, h - 9 + w * 0.818, z, w, w * 1.81, w)
    for (let n = 0; n < 3; n++)
      for (let j = -2; j < 3; j++) {
        if (rand() < 0.53) continue
        const turn = a + PI + j * 0.51
        add(
          2,
          rand() > 0.21 ? 0xffbe5b : 0x8bf6ff,
          x + sin(turn) * w * 0.459,
          h - 9 - 0.72 - n * 0.636,
          z + cos(turn) * w * 0.459,
          0.104,
          0.32,
          0.115,
          turn,
        )
      }
  }
  for (const [i, batch] of batches.entries()) {
    batch.count = counts[i]
    scene.add(batch)
  }
}
