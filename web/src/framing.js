import * as T from 'three'
import { mineralSurface } from './mineral.js'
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
  varying vec3 tint, world;
  varying vec2 faceUV;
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
      // The four corners of each face keep their original UVs even
      // when the fragments tumble, land or fly back into the arch.
      int cornerID=gl_VertexID%4;
      faceUV=vec2(cornerID==0||cornerID==3?0.:1.,cornerID<2?0.:1.);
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
      world=q;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
  fragmentShader:
    common +
    mineralSurface +
    `
    varying vec3 surface,n;
    varying float grain,wood,repair;
    uniform sampler2D stone;
    float etch(float d,float w){
      float a=max(.00065,fwidth(d)*.62);
      return (1.-smoothstep(w-a,w+a,d))*min(1.,w/a);
    }
    void main(){
      vec3 V=normalize(cameraPosition-world);
      vec3 sun=normalize(vec3(-.57,.82,.57));
      float side=sign(surface.x);
      float x=abs(surface.x)-1.808;
      float y=surface.y-1.487;
      vec2 uv=surface.xy+surface.z*vec2(.31,.77)+.12*grain;
      vec2 st=mix(uv*.74,uv*vec2(2.94,.39),wood);
      vec3 a=texture2D(stone,st).rgb;
      vec3 b=texture2D(stone,uv*3.03).rgb;
      vec4 orm=texture2D(finishMap,st);

      float edge=min(min(faceUV.x,1.-faceUV.x),min(faceUV.y,1.-faceUV.y));
      float cavity=mix(.43,1.,smoothstep(.0,.11,edge))*orm.r;
      float dark=.72+.34*a.b+.35*(b.b-.5)+.063*grain;
      float veins=.5+.5*sin(dot(uv,vec2(23.,17.))+a.b*7.+b.b);
      vec3 slate=mix(vec3(.054,.066,.094),vec3(.131,.172,.214),orm.a);
      slate+=vec3(.123,.14,.164)*pow(veins,23.)*b.b;
      float grainX=x*245.+a.b*7.+sin(y*11.+grain)*.4+b.b*1.72;
      float grainAA=1.-smoothstep(1.7,4.4,fwidth(grainX));
      vec3 oak=mix(vec3(.042,.012,.014),vec3(.216,.063,.029),.3+.36*a.b+.19*sin(grainX)*grainAA);
      vec3 base=mix(slate,oak,wood)*dark;
      // Brass wire follows a continuous design across the oak panels.
      // Two nested pointed arches run up to an engraved central eye.
      float u=abs(x), v=abs(y);
      float facing=smoothstep(.02,.068,surface.z-1.05)*wood;
      float bezel=abs(max(u-.198,v-.666));
      float lozenge=abs(u+.285*v-.169);
      float eye=abs(length(vec2(x,v+.195))-.251);
      float bead=length(vec2(x,y));
      float floral=abs(length(vec2(u+.104,(v-.279)*.53))-.167);
      float knot=abs(length(vec2(u-.091,v-.537))-.028);
      float line=min(min(eye,lozenge),min(min(floral,knot),min(bezel,abs(bezel-.018))));
      line=min(line,abs(v-.687));
      float jewelry=etch(line,.006)*facing;
      float pin=(1.-smoothstep(.029,.038,bead))*facing;
      float recess=etch(abs(bezel-.008),.007)*facing;
      float shoulder=1.-smoothstep(.019,.084,edge);
      float trim=etch(abs(edge-.046),.014)*(1.-wood)*smoothstep(.11,.76,abs(n.z));
      float alloy=max(max(jewelry,trim),pin);
      base*=1.-.52*recess;
      base=mix(base,vec3(.44,.195,.054)*(.51+.76*orm.b),alloy);
      vec3 N=stoneNormal(world,n,st,a.rg-.5+.43*(b.rg-.5),mix(.33,.17,wood));
      vec3 R=reflect(-V,N);
      vec3 lamp=vec3(1.,.452,.19);
      float fr=pow(1.-clamp(dot(N,V),0.,1.),4.);
      float bevel=1.-smoothstep(.79,.99,abs(n.z));
      float patina=alloy*(.45+.55*orm.b);
      vec3 lit=base*(vec3(.225,.278,.476)+vec3(1.24,.94,.71)*max(0.,dot(N,sun)));
      lit+=base*tint*(.16+.48*max(0.,dot(N,normalize(vec3(-side,.19,.04)))));
      lit+=base*lamp*(1.79*exp(-2.2*abs(world.y-.59))+.51*exp(-1.51*abs(world.y-2.37)));
      lit*=cavity*(.72+.28*smoothstep(.045,.6,world.y))*(1.-shoulder*.17);
      lit+=finishLobe(N,V,sun,base,orm,alloy>.5)*(.81+.93*alloy);
      float streak=exp(-19.*abs(R.x-.37*R.z))*1.12+.86*exp(-25.*abs(R.y+.061));
      lit+=lamp*patina*(.14+.92*streak+.43*fr);
      lit+=tint*(pin*.86+(.021+.46*fr)*(.31+bevel*.42)*orm.b);
      lit+=vec3(.74,1.28,1.21)*repair*.67;
      gl_FragColor=vec4(lit,1.);
      #ifndef TONE_MAPPING
        gl_FragColor.a-=.35*patina+.052*wood;
      #endif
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

export function createFrames(root, lights, maps) {
  const age = new T.Vector3(2, 2, 2)
  const broken = lights.map(() => new T.Vector3())
  const uniforms = { ...maps, age: { value: age }, broken: { value: broken }, glow: { value: lights } }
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
