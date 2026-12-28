import * as T from 'three'
import { registerPlane, underwater, mirrorSurface } from './planar.js'
import { carved } from './engraving.js'

const project = `
  varying vec3 vWorld;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    vWorld=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`
const display = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`

// A single plane shares the image of the moon gate between the pool and
// the damp stonework. The narrow grooves stay dark as the viewing angle falls.
export function basin(scene, time) {
  const mirror = registerPlane(scene, -0.042)
  const sea = new T.ShaderMaterial({
    uniforms: { ...mirror, time },
    vertexShader: project,
    fragmentShader: `
      varying vec3 vWorld;
      uniform float time;
      ${underwater}
      ${mirrorSurface}
      void main(){
        vec3 eye=normalize(cameraPosition-vWorld);
        vec2 q=vWorld.xz;
        float shore=length(q)-6.29;
        vec3 rip=ripples(.59*q,time*.82);
        #ifdef ABYSS_SURFACE
          // Short concentric ripples where the squall hits the lake.
          vec2 pos=q*2.35;
          vec2 cell=floor(pos);
          float seed=fract(sin(dot(cell,vec2(17.823,237.36)))*6724.21);
          float phase=fract(time*1.68+seed);
          vec2 p=fract(pos)-.5+.23*(vec2(seed,fract(seed*57.))-.5);
          float d=length(p);
          float f=(d-.33*phase)*61.;
          rip.xy+=p/(d+.001)*sin(f)*(1.-smoothstep(.0,5.,abs(f)))*(1.-phase)*1.48*season.z;
        #endif
        vec3 n=normalize(vec3(.095*rip.x,1.,.095*rip.y));
        float angle=max(0.,dot(n,eye));
        float fresnel=.058+.942*pow(1.-angle,5.);
        float foam=(1.-smoothstep(.0,.44,shore+.13*rip.x))*(.36+.56*rip.z);
        vec3 deep=mix(vec3(.034,.49,.42),vec3(.006,.065,.132),smoothstep(.0,4.7,shore));
        deep+=vec3(.09,.68,.67)*(foam+.36*rip.z*exp(-abs(shore)*.38));
        vec3 light=normalize(vec3(-.2,.56,-1.));
        vec3 reflection=reflect(-eye,n);
        vec3 sky=mix(vec3(.051,.175,.28),vec3(.27,.58,.64),max(0.,reflection.y));
        vec3 c=specularPlane(mix(deep,sky,fresnel),vWorld,rip.xy*.016,.46,.32+.61*fresnel);
        c+=vec3(.76,1.3,1.73)*pow(max(0.,dot(reflection,light)),175.);
        c=mix(c,vec3(.121,.278,.363),smoothstep(8.,46.,length(cameraPosition-vWorld)));
        #ifdef ABYSS_SURFACE
        c*=vec3(.32,.23,.21)*(.68+.74*season.x);
        c+=vec3(.024,.031,.023)*foam;
        #endif
        gl_FragColor=vec4(c,1.);
        ${display}
      }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(165, 165), sea)
  plane.rotation.x = -Math.PI * 0.5
  plane.position.y = -0.042
  plane.name = 'Lagune'
  scene.add(plane)

  const material = carved('basalt', 186)
  for (const tex of new Set([material.map, material.normalMap, material.roughnessMap]))
    tex.repeat.set(3.2, 3.2)
  material.normalScale.set(0.27, 0.27)
  material.color.setRGB(0.73, 0.975, 1.04)
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mirror, { time })
    shader.vertexShader =
      'varying vec3 vWorld;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vWorld=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'varying vec3 vWorld; uniform float time;\n' + mirrorSurface + underwater + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      diffuseColor.rgb=mix(vec3(.026,.078,.084),diffuseColor.rgb,.52);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
       vec2 floorUV=vWorld.xz;
       float r=length(floorUV);
       float a=atan(floorUV.y,floorUV.x+.0001)/6.2831853;
       float band=fract(r*1.24);
       float part=fract(a*(r>2.42?32.:16.)+.5*mod(floor(1.24*r),2.));
       float crack=min(min(band,1.-band)*.81,min(part,1.-part)*r*(r>2.42?.196:.392));
       float layer=smoothstep(.002,.016,crack);
       float trimming=abs(fract(r*.62+.5)-.5);
       float wear=1.-smoothstep(.18,.93,abs(.55*sin(a*37.6991118)+.3*cos(a*75.3982237)+.39*sin(r*6.)));
       vec3 ripple=ripples(floorUV*.56,time);
       vec3 eye=normalize(cameraPosition-vWorld);
       float wet=(.09+.1*wear+.27*pow(1.-max(0.,eye.y),2.6))*(.08+.92*layer);
       outgoingLight*=mix(.22,1.,layer);
       outgoingLight+=vec3(.28,.11,.041)*(1.-smoothstep(.003,.008,trimming))*.78;
       outgoingLight+=.076*ripple.z*vec3(.39,.91,1.)*smoothstep(1.5,6.3,r);
       outgoingLight=specularPlane(outgoingLight,vWorld,.002*ripple.xy,1.57+ripple.x*.27,wet);
       #include <opaque_fragment>
    `,
      )
  }
  const floor = new T.Mesh(new T.CircleGeometry(6.32, 128), material)
  floor.rotation.x = -Math.PI * 0.5
  floor.receiveShadow = true
  floor.name = 'Nacre'
  scene.add(floor)
}

export function horizon(scene, time, rand) {
  const sky = new T.Mesh(
    new T.SphereGeometry(77, 40, 22),
    new T.ShaderMaterial({
      uniforms: { time },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: project,
      fragmentShader: `
   varying vec3 vWorld;
   uniform float time;
   float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float noise(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
   }
   void main(){
     vec3 v=normalize(vWorld-cameraPosition);
     float h=max(.0,v.y);
     vec2 q=(v.xz+.017*time*vec2(.21,0.))/(h+.14);
     float cloud=.61*noise(q)+.29*noise(q*2.7)+.1*noise(q*9.);
     vec3 c=mix(vec3(.289,.567,.615),vec3(.006,.035,.15),smoothstep(-.12,.42,v.y));
     c+=vec3(.275,.209,.266)*smoothstep(.54,.91,cloud)*smoothstep(-.1,.18,h);
     vec3 dir=normalize(vec3(-.043,.099,-1.));
     float d=distance(v,dir);
     float veil=smoothstep(.36,.86,cloud);
     vec3 halo=vec3(.53,1.12,1.6)*(.069/(d+.018))*(1.-.49*veil);
     c+=halo;
     float eclipse=distance(v,normalize(dir+vec3(.029,.013,0.)));
     float disc=1.-smoothstep(.079,.081,d);
     float shade=smoothstep(.077,.079,eclipse);
     c=mix(c,vec3(.062,.185,.338)+halo*.46+vec3(.92,1.16,1.35)*shade*2.,disc);
     #ifdef ABYSS_WEATHER
        c=airColumn(c,v,.84);
      #endif
      gl_FragColor=vec4(c,1.);
     ${display}
   }`,
    }),
  )
  sky.renderOrder = -5
  scene.add(sky)
  // Give the ridges genuine depth at the ends of the orbit.
  // Eroded ridgelines. Sample angular bands on closed rings, then draw
  // the creases down to the shore. A suspended mist softens the foothills.
  for (let layer = 0; layer < 3; layer++) {
    const geo = new T.BufferGeometry(),
      vertices = [],
      colors = [],
      indices = []
    const steps = 680,
      depth = 10,
      r = 23 + layer * 11
    const bands = [9, 18, 36, 72, 144, 288].map((count) => {
      const values = Array.from({ length: count }, rand)
      return (u) => {
        const f = (2 + (u % 1)) * count,
          i = Math.floor(f)
        const v = f - i
        return T.MathUtils.lerp(values[i % count], values[(i + 1) % count], v * v * (3 - 2 * v))
      }
    })
    for (let i = 0; i < steps; i++) {
      const u = i / steps,
        a = u * Math.PI * 2
      const valley = 0.34 + 0.66 * Math.min(1, 2.1 * Math.abs(Math.sin(a)))
      const ridge = bands.reduce((a, f, j) => a + Math.abs(f(u) - 0.42) * 0.63 ** j, 0)
      const h = valley * (1.9 + 1.4 * layer + ridge * 7.7)
      for (let j = 0; j <= depth; j++) {
        const v = j / depth
        const runoff = bands[4](u + 0.004 * Math.sin(a * 7 + v * 5)) - 0.5
        const spur = 1.6 * bands[2](u - 0.012 * v) + runoff + 0.16 * rand()
        const distance = r + 5 * v - 3.1 * spur * (1 - 0.79 * v)
        const y = -0.37 + (h + 0.37) * v ** 1.5 + (0.7 * runoff + 0.17 * rand()) * Math.sin(v * Math.PI)
        vertices.push(distance * Math.sin(a), y, distance * Math.cos(a))
        const f = 0.46 + 0.64 * runoff + 0.29 * v + 0.41 * Math.max(0, y - 4.1)
        colors.push(0.02 * f, 0.095 * f, 0.135 * f)
        const prev = (depth + 1) * ((i + steps - 1) % steps) + j,
          k = i * (depth + 1) + j
        if (j < depth) indices.push(prev, k, prev + 1, k, k + 1, prev + 1)
      }
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const cliffs = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.89 })
    cliffs.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float level;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n level=position.y;',
        )
      shader.fragmentShader =
        'varying float level;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight=mix(outgoingLight,vec3(.11,.29,.37),.68*exp(-abs(level)*.87));\n#ifdef ABYSS_SURFACE\n outgoingLight*=vec3(.39,.35,.32);\n#endif\n#include <opaque_fragment>',
        )
    }
    const land = new T.Mesh(geo, cliffs)
    land.name = 'Archipel'
    scene.add(land)
  }
}
