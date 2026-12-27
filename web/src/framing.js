import * as T from 'three'
import { impact } from './sound.js'

// The chipped stone shoes, oak cheeks and voussoirs share the corresponding
// glass band's saved progress. Each fragment is a closed bevelled prism.
// Build the three bays in one indexed geometry so all debris costs one draw.
export function frameGeometry() {
  const pos = [],
    pivot = [],
    anatomy = [],
    flight = [],
    triangles = []
  function block(bay, band, quad, z, depth) {
    // Mirroring the left jamb reverses winding. Keep the carved face outside.
    if (band !== 2 && quad[0][0] < 0) quad.reverse()
    const id = pos.length / 120
    const noise = (n) => Math.sin(17.118 * id + 19.2 * n)
    const x = quad.reduce((sum, p) => sum + p[0], 0) / 4,
      y = quad.reduce((sum, p) => sum + p[1], 0) / 4
    const launch = 0.42 + 0.31 * noise(1) + (band === 1 ? 0.79 : 0.13)
    const scatter = 2.49 + 0.34 * noise(2) + (band === 0 ? 0.37 : 0)
    const lateral = band === 2 ? noise(6) * 1.69 : x * (0.48 + 0.38 * noise(5))
    const spin = noise(3) * (band === 1 ? 10 : 4)
    function vertex(i, inset, h) {
      const [u, v] = quad[i]
      pos.push(u + (x - u) * inset, v + (y - v) * inset, z + h * depth)
      pivot.push(x, y, z)
      anatomy.push(bay, band, depth, noise(4))
      flight.push(launch, lateral, scatter, spin)
    }
    function face(a, b, c, d) {
      const start = pos.length / 3
      for (const args of [a, b, c, d]) vertex(...args)
      triangles.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    const back = (i) => [i, 0, -1],
      lip = (i) => [i, 0, 0.68],
      top = (i) => [i, 0.13, 1]
    face(back(3), back(2), back(1), back(0))
    face(top(0), top(1), top(2), top(3))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(back(i), back(j), lip(j), lip(i))
      face(lip(i), lip(j), top(j), top(i))
    }
  }
  for (let bay = 0; bay < 3; bay++) {
    for (const side of [-1, 1]) {
      // The alternating joints are shared, including the torn ends of the
      // split beams. Underlying iron rail and the lanterns remain in place.
      for (let j = 0; j < 4; j++) {
        const h = 0.14 + 0.165 * j,
          notch = j % 2 ? 0.026 : -0.026
        const a = 1.48 + 0.028 * j,
          b = 2.05 - 0.021 * j
        block(
          bay,
          0,
          [
            [a * side, h + notch],
            [b * side, h - notch],
            [b * side, h + 0.164 + notch],
            [a * side, h + 0.164 - notch],
          ],
          1.139,
          0.123,
        )
      }
      function joint(i, j) {
        const offset = j === 0 || j === 4 ? 0 : 0.104 * Math.sin(17 * i + 9 * j)
        return [side * (1.576 + 0.116 * i + 0.026 * Math.sin(0.82 * j)), 0.77 + 0.362 * j + offset]
      }
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          block(
            bay,
            1,
            [joint(i, j), joint(i + 1, j), joint(i + 1, j + 1), joint(i, j + 1)],
            1.073 + 0.013 * (i % 2),
            0.093,
          )
        }
    }
    function arch(i, outer) {
      const theta = (Math.PI * i) / 23
      const step = outer ? (i === 11 || i === 12 ? 0.22 : 0.1) : -0.11
      return [(1.98 + step) * Math.cos(theta), 2.13 + (2.155 + step) * Math.sin(theta)]
    }
    for (let i = 0; i < 23; i++) {
      block(bay, 2, [arch(i, false), arch(i, true), arch(i + 1, true), arch(i + 1, false)], 0.825, 0.077)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(triangles)
  for (const [name, array, size] of [
    ['position', pos, 3],
    ['centre', pivot, 3],
    ['anatomy', anatomy, 4],
    ['flight', flight, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(array, size))
  geo.computeVertexNormals()
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 1.9), 8)
  return geo
}

const common = `
  uniform vec3 age;
  uniform vec3 broken[3];
  uniform vec3 glow[3];
  varying vec3 tint;
`

const frameShader = {
  vertexShader:
    common +
    `
    attribute vec3 centre;
    attribute vec4 anatomy,flight;
    varying vec3 surface, n;
    varying float grain,wood,repair;
    mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
      int cell=int(anatomy.x), band=int(anatomy.y);
      wood=band==1?1.:0.;
      grain=anatomy.w;
      surface=position;
      float damage=broken[cell][band];
      float k=smoothstep(0.,1.,damage);
      float t=max(0.,age[cell]-.04-.035*grain-.045*anatomy.y);
      float floorY=anatomy.z+.017+.016*abs(grain);
      float vy=flight.x;
      float landing=(vy+sqrt(vy*vy+19.62*max(0.,centre.y-floorY)))/9.81;
      float rise=min(landing,t);
      float bounceTime=mix(.16,.29,wood);
      float bounce=clamp(t-landing,0.,bounceTime);
      float y=max(floorY,centre.y+vy*rise-4.905*rise*rise)+4.905*bounce*(bounceTime-bounce);
      float path=clamp(rise/landing,0.,1.);
      vec3 target=mix(centre,vec3(flight.y,y,flight.z),path*(2.-path));
      target.y=y;
      vec3 p=position-centre;
      n=normal;
      float turn=flight.w*(rise+bounce*.33)*k;
      p.xy=spin(turn)*p.xy;n.xy=spin(turn)*n.xy;
      float tilt=-1.57079633*smoothstep(.03,1.,path)*k;
      p.yz=spin(tilt)*p.yz;n.yz=spin(tilt)*n.yz;
      vec3 q=mix(centre,target,k)+p;
      q.y=max(q.y,.014);q.x+=4.5*(anatomy.x-1.);
      repair=4.*damage*(1.-damage);
      tint=glow[cell];
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
  fragmentShader:
    common +
    `
    varying vec3 surface,n;
    varying float grain,wood,repair;
    void main(){
      vec3 norm=normalize(n);
      vec3 sun=normalize(vec3(-.57,.82,.57));
      float warp=sin(surface.y*12.+grain)*.45+sin(surface.y*3.)*1.6;
      float fiber=surface.x*152.+warp+5.*grain;
      float grit=dot(surface,vec3(89.77,44.31,50.43))+grain*4.;
      float shade=.74+.16*grain+.13*sin(grit+1.65*sin(grit*.72));
      vec3 stone=vec3(.29,.29,.35)*shade;
      vec3 oak=mix(vec3(.135,.032,.011),vec3(.61,.195,.041),.6+.23*sin(fiber)+.14*sin(fiber*2.7));
      vec3 base=mix(stone,oak,wood);
      float bevel=smoothstep(.12,.48,1.-abs(norm.z));
      float ornament=wood*step(.91,sin(10.*surface.y))*smoothstep(.76,.92,norm.z);
      base=mix(base,vec3(.71,.34,.084),max(ornament,bevel*.42));
      vec3 lit=base*(vec3(.42,.52,.76)+vec3(1.48,1.14,.86)*max(0.,dot(norm,sun)));
      lit+=base*tint*(.175+.35*abs(norm.x));
      lit+=vec3(.74,1.28,1.21)*repair*.67;
      gl_FragColor=vec4(lit,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

// Dust and curling splinters rise only for an opening seen by the player.
// Re-entry and motion reduction show the final pose immediately.
function dust(uniforms) {
  const points = []
  for (let i = 0; i < 3; i++) for (let j = 0; j < 90; j++) points.push(i, j, Math.sin(j * 2.41 + i))
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      common +
      `
      varying float opacity;
      void main(){
        int cell=int(position.x);
        float seed=position.y;
        float t=clamp(age[cell]-.11-.43*abs(position.z),0.,1.24);
        float k=t/1.24;
        float side=mod(seed,2.)<.5?-1.:1.;
        vec3 p=vec3(4.5*(position.x-1.)+side*(1.65+position.z*t),.26+abs(sin(seed*8.35))*(1.23+t*.74),1.44+1.61*t);
        p.x+=.23*t*sin(seed+5.*t);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((8.+42.*k+15.*position.z)/max(.4,-mv.z),1.,48.);
        tint=mix(vec3(1.,.51,.21),vec3(.43,.64,.93),abs(position.z));
        opacity=.47*sin(k*3.14159)*broken[cell].z;
      }`,
    fragmentShader:
      common +
      `
      varying float opacity;
      void main(){
        float fade=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(tint,opacity*fade*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new T.Points(geo, material)
  cloud.frustumCulled = false
  cloud.visible = false
  return cloud
}

export function createFrames(root, lights) {
  const age = new T.Vector3(2, 2, 2)
  const broken = lights.map(() => new T.Vector3())
  const uniforms = { age: { value: age }, broken: { value: broken }, glow: { value: lights } }
  const frame = new T.Mesh(frameGeometry(), new T.ShaderMaterial({ uniforms, ...frameShader }))
  frame.name = 'Gallery / stone shoes, oak cheeks and arches'
  const cloud = dust(uniforms)
  root.add(frame, cloud)
  const previous = []
  return (i, slot, sample, motion) => {
    if (i === 0) cloud.visible = false
    const { elapsed, bands } = sample
    const prior = previous[i]
    const breach = slot?.breach
    const brokenNow = !!breach?.aggravated
    const progress = brokenNow ? breach.progress : 3
    if (prior?.room && prior.room === slot?.room) {
      const x = 4.5 * (i - 1)
      if (!prior.damage && brokenNow) impact('timber', 0.88, [x, 1.4, 1.12])
      if (
        brokenNow &&
        ((motion && prior.time < 0.44 && elapsed >= 0.44 && elapsed < 1.6) || (!motion && !prior.damage))
      )
        impact('rubble', 0.88, [x, 0.24, 2.38])
      if (prior.damage && progress > prior.progress)
        impact('rebuild', 0.72, [x, 0.72 + prior.progress * 1.34, 1.12])
    }
    previous[i] = { room: slot?.room, damage: brokenNow, progress, time: elapsed }
    age.setComponent(i, elapsed)
    broken[i].fromArray(bands)
    if (motion && brokenNow && elapsed < 1.7) cloud.visible = true
  }
}
