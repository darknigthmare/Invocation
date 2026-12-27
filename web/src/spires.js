import * as T from 'three'

// The glass wing hangs above a flooded district. The profile is swept once,
// then instanced around the lake. Only the stonework scales with tower height.
// The eaves, crown and finial always follow the width of the masonry.
const circle = Math.PI * 2
const strata = [
  [0.573, 0, 0],
  [0.475, 0.19, 0],
  [0.451, 1, -0.212],
  [0.515, 1, -0.129],
  [0.523, 1, -0.065],
  [0.491, 1, -0.047],
  [0.491, 1, 0.035],
  [0.562, 1, 0.051],
  [0.432, 1, 0.163],
  [0.174, 1, 0.721],
  [0.155, 1, 0.764],
  [0.183, 1, 0.783],
  [0.041, 1, 1.202],
  [0.052, 1, 1.236],
  [0.001, 1, 1.431],
]
function profile(reduce) {
  const pos = [],
    place = [],
    index = []
  const sides = 8
  const lines = reduce ? [0, 2, 4, 7, 9, 14] : strata.map((_, i) => i)
  for (const [row, k] of lines.entries()) {
    const [w, y, dy] = strata[k]
    for (let side = 0; side <= sides; side++) {
      const angle = (circle * side) / sides
      const i = pos.length / 3,
        a = i - sides - 1
      pos.push(w * Math.sin(angle), y, w * Math.cos(angle))
      place.push(side, dy, k)
      if (row && side) index.push(a - 1, a, i - 1, a, i, i - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('moulding', new T.Float32BufferAttribute(place, 3))
  geo.setIndex(index)
  return geo
}

const vary = `
  varying vec3 worldPoint;
  varying vec3 facet;
  flat varying float lane;
`
const vertex = `
  ${vary}
  attribute vec3 moulding;
  void main() {
    vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
    float w=length(instanceMatrix[0].xyz);
    float h=instanceMatrix[1].y;
    lane=float(gl_InstanceID);
    float offset=moulding.y*w;
    if(offset>0.)offset*=.66+.85*fract(lane*.381966);
    p.y+=offset;
    facet=vec3(moulding.x,(1.-position.y)*h-offset,moulding.z);
    worldPoint=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`
const stone = `
  ${vary}
  uniform vec3 luna;
  uniform float time;
  float roll(float n) {return fract(17.37*fract(n*.7186)*(31.23+fract(n*.373)));}
  float strip(float x,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(x));}
  void main() {
    vec3 n=normalize(cross(dFdx(worldPoint),dFdy(worldPoint)));
    float light=max(0.,dot(n,luna));
    float face=fract(facet.x)-.5;
    float depth=length(worldPoint-cameraPosition);
    float y=facet.y;
    float lintel=facet.z;
    float line=max(.004,fwidth(y))*.65;
    float edge=max(.002,fwidth(facet.x))*.68;
    float seed=roll(lane+.171)*43.;
    vec3 color=mix(vec3(.006,.011,.029),vec3(.023,.037,.068),.33+.67*fract(seed));
    float bloom=0.;
    if(lintel<2.){
      // Alternating voussoirs, sunken windows and a trefoil at the crown.
      float floorNo=floor((y-.282)/1.246);
      float row=(y-.282)/1.246-floorNo;
      float v=row-.52;
      float unit=floor(facet.x)+seed+floorNo*7.3145;
      float x=abs(face);
      float mullion=abs(x-.126);
      float arch=max(mullion-.097,max(v-.259,-v-.141+1.94*mullion));
      float circle=length(vec2(face*.89,(v+.22)*.66))-.055;
      float win=min(arch,circle);
      float blur=max(.009,.55*(edge+line));
      float valid=step(.305,y);
      float panes=(1.-smoothstep(-blur,blur,win))*valid;
      float rail=strip(row-.004,.044,line);
      float blocks=fract(y*5.2);
      float joints=fract(facet.x*2.+.5*mod(floor(y*5.2),2.));
      float mortar=(1.-smoothstep(.0,.08,min(blocks,joints)))*(1.-smoothstep(.04,.137,line));
      color*=1.-.33*mortar+.39*rail;
      color*=.54+.46*smoothstep(-.05,.076,win);
      color*=1.+.38*strip(x-.424,.026,edge);
      float fire=roll(unit+9.728);
      vec3 lamp=mix(vec3(2.84,1.083,.277),vec3(.269,1.447,1.764),step(.822,roll(unit+1.789)));
      lamp*=.856+.08*sin(time*2.7+unit*13.8)+.064*cos(time*9.47+unit);
      float lit=step(.642,fire)*smoothstep(-7.6,-4.47,worldPoint.y)*(.63+.37*fire);
      color+=lamp*lit*(panes*.97+.17*exp(-max(.0,win)*10.)*valid);
      bloom=lit*panes;
    }else{
      float tile=fract(y*10.4);
      float seam=strip(abs(face)-.497,.033,edge);
      float trim=step(2.53,lintel)*(1.-step(4.,lintel))+step(10.,lintel)*(1.-step(11.25,lintel));
      color=mix(color,vec3(.031,.079,.12),.42);
      color*=.84+.16*tile+seam*.437;
      color+=vec3(.09,.043,.012)*(trim+.86*step(12.5,lintel));
      color+=vec3(.071,.13,.16)*pow(light,5.)*(.54+seam);
    }
    float wash=exp(-max(0.,worldPoint.y+6.53)*.39);
    float haze=1.-exp(-.00077*depth*depth);
    color*=(.73+.53*light+.32*max(0.,n.y));
    color=mix(color,vec3(.024,.068,.134),min(.91,.093+haze*.67+wash*.38)*(1.-bloom*.568));
    color+=vec3(.007,.032,.054)*wash;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// A continuous stone arch springs from the flanks of its two towers.
// The intrados, coping and the two faces share the same span.
function causeway() {
  const pos = [],
    index = [],
    tint = []
  const color = new T.Color()
  for (let i = 0; i <= 24; i++) {
    const u = i / 24
    const h = -3.711 + Math.pow(1 - Math.pow(Math.abs(2 * u - 1), 1.3), 0.52) * 3.125
    const last = pos.length / 3
    for (const [z, y, c] of [
      [-0.451, 0.103, 0x806950],
      [-0.451, 0, 0x395072],
      [-0.387, -0.19, 0x162338],
      [-0.387, h + 0.169, 0x243b51],
      [-0.44, h, 0x415176],
      [0.44, h, 0x1a3348],
      [0.387, h + 0.169, 0x25445d],
      [0.387, -0.19, 0x1b2c43],
      [0.451, 0, 0x395072],
      [0.451, 0.103, 0x806950],
      [-0.451, 0.103, 0x44567c],
    ]) {
      const k = pos.length / 3
      pos.push(u - 0.5, y, z)
      tint.push(...color.setHex(c).toArray())
      if (i && k !== last) index.push(k - 12, k - 11, k, k - 12, k, k - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(index)
  return geo
}

// Separate belfry view of the same flooded district, above the rooftops.
export function distantRoofs(count, uniforms) {
  const towers = new T.InstancedMesh(
    profile(false),
    new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: stone }),
    count,
  )
  towers.frustumCulled = false
  return towers
}

export function spires(scene, rand, uniforms) {
  const full = profile(false),
    low = profile(true)
  const stonework = new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: stone })
  const towers = new T.InstancedMesh(full, stonework, 155)
  towers.name = 'Quartier des Lanternes'
  towers.frustumCulled = false
  const road = new T.InstancedMesh(
    causeway(),
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    31,
  )
  road.name = 'Chaussée de la lune'
  const dummy = new T.Object3D()
  let spans = 0,
    count = 0
  function column(x, z, h, w, a) {
    dummy.position.set(x, -9, z)
    dummy.scale.set(w, h, w)
    dummy.rotation.y = a
    dummy.updateMatrix()
    towers.setMatrixAt(count++, dummy.matrix)
  }
  const main = []
  for (let i = 0; i < 31; i++) {
    const a = ((i + 0.23) * circle) / 31
    const r = 28.74 + 1.65 * Math.sin(a * 3)
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    const h = 7.89 + rand() * 2.38 + Math.pow(rand(), 3) * 2.2
    const width = 1.77 + rand() * 1.14
    column(x, z, h, width, a)
    main.push({ x, z, h, width, a })
  }
  for (const [i, t] of main.entries()) {
    const next = main[(i + 1) % main.length]
    const from = Math.min(t.h, next.h)
    if (i % 5 !== 3) {
      const dx = next.x - t.x,
        dz = next.z - t.z
      dummy.position.set((t.x + next.x) * 0.5, from - 10.677, (t.z + next.z) * 0.5)
      dummy.rotation.y = -Math.atan2(dz, dx)
      dummy.scale.set(Math.hypot(dx, dz), 1, 1)
      dummy.updateMatrix()
      road.setMatrixAt(spans++, dummy.matrix)
    }
    const a = t.a + 0.12
    column(
      t.x + 0.41 * t.width * Math.cos(a),
      t.z - 0.41 * t.width * Math.sin(a),
      t.h * 0.9,
      t.width * 0.39,
      t.a,
    )
    column(
      t.x - 0.4 * t.width * Math.cos(a),
      t.z + 0.4 * t.width * Math.sin(a),
      t.h * 0.96,
      t.width * 0.33,
      t.a,
    )
    for (const sign of [-1, 1]) {
      const r = sign > 0 ? 32 + 3.99 * rand() : 23.61 + 2.55 * rand()
      const h = sign > 0 ? 6.72 + rand() ** 2 * 9.41 : 3.18 + rand() ** 2 * 5.04
      column(r * Math.sin(a), r * Math.cos(a), h, 1.31 + 1.33 * rand(), a)
    }
  }
  towers.count = count
  road.count = spans
  scene.add(towers, road)
  return {
    detail(reduce) {
      towers.geometry = reduce ? low : full
    },
    dispose() {
      ;(towers.geometry === low ? full : low).dispose()
    },
  }
}
